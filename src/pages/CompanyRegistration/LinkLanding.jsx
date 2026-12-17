// Public page behind the link Bizpole sends to each director / shareholder / partner
// (/creg/:token, contract §16). No portal login.
//
// 1. Read the token, keep it for this tab, and remove it from the address bar at once
//    (navigate to /creg, replace) so it isn't in history, screenshots, analytics or a Referer.
// 2. <meta name="referrer" content="no-referrer"> while this page is open.
// 3. GET /api/creg-link → who it is for + where a code can go → OTP → 60-minute session.
// 4. The registration workspace, limited to this person's own details and documents. With
//    customer data entry off (the default) it is review-and-sign only and opens on the form.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import bizpoleLogo from "../../assets/images/logoofbizpole.png";
import {
  createLinkClient,
  forgetLink,
  getRememberedLinkToken,
  messageForError,
  rememberLinkToken,
} from "../../api/CompanyRegistrationApi";
import { OtpPanel } from "../../components/companyRegistration/OtpDialog";
import { Notice, Spinner, btnPrimary, btnSecondary } from "../../components/companyRegistration/CregUi";
import { formatDate } from "../../components/companyRegistration/cregLabels";
import RegistrationWorkspace from "./RegistrationWorkspace";

/** Sets a no-referrer policy for as long as the page is mounted. */
function useNoReferrer() {
  useEffect(() => {
    let meta = document.head.querySelector('meta[name="referrer"]');
    const previous = meta ? meta.getAttribute("content") : null;
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "referrer");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "no-referrer");
    return () => {
      if (previous === null) meta.remove();
      else meta.setAttribute("content", previous);
    };
  }, []);
}

function Shell({ children, wide = false }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF8DC] via-white to-[#FFF1EE] px-3 py-5 sm:px-4 sm:py-8">
      <div className={`mx-auto w-full ${wide ? "max-w-5xl" : "max-w-md"}`}>
        <div className="mb-5 flex justify-center">
          <img src={bizpoleLogo} alt="Bizpole" className="h-10 object-contain mix-blend-multiply sm:h-12" />
        </div>
        {children}
      </div>
    </div>
  );
}

const STOP_VIEWS = {
  invalid: {
    title: "This link isn't working",
    text: "It may have expired, been replaced by a newer link, or been switched off. Please ask your Bizpole contact to send you a new link.",
  },
  off: {
    title: "Not available right now",
    text: "Online details collection is switched off at the moment. Your Bizpole contact will help you complete your registration.",
  },
  signedOut: {
    title: "You've signed out",
    text: "To continue later, open the link from your message again.",
  },
};

export default function LinkLanding() {
  useNoReferrer();
  const { token: tokenInPath } = useParams();
  const navigate = useNavigate();
  const client = useMemo(() => createLinkClient(), []);

  // "loading" | "otp" | "ready" | "invalid" | "off" | "signedOut" | "error"
  const [view, setView] = useState("loading");
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [context, setContext] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  // Step 1: capture + scrub the token (runs before anything is fetched).
  const [tokenReady, setTokenReady] = useState(false);
  useEffect(() => {
    if (tokenInPath) {
      // Keep it (or drop a malformed one), then scrub the address bar. This effect runs again
      // for /creg (same or remounted component) and continues from the remembered token.
      if (!rememberLinkToken(tokenInPath)) forgetLink();
      navigate("/creg", { replace: true });
      return;
    }
    if (!getRememberedLinkToken()) {
      setView("invalid");
      return;
    }
    setTokenReady(true);
  }, [tokenInPath, navigate]);

  const stopFor = (err) => {
    if (err?.code === "LINK_INVALID" || err?.code === "NOT_FOUND") {
      forgetLink();
      setView("invalid");
      return true;
    }
    if (err?.code === "FEATURE_OFF") {
      setView("off");
      return true;
    }
    return false;
  };

  const loadInfo = useCallback(async () => {
    setView("loading");
    try {
      const d = await client.getLinkInfo();
      setInfo(d || {});
      setView("otp");
    } catch (err) {
      if (stopFor(err)) return;
      setError(err);
      setView("error");
    }
  }, [client]);

  const openWorkspace = useCallback(async () => {
    setView("loading");
    try {
      const ctx = await client.getContext();
      setContext(ctx);
      setView("ready");
    } catch (err) {
      if (err.code === "LINK_SESSION_REQUIRED") {
        loadInfo();
        return;
      }
      if (stopFor(err)) return;
      setError(err);
      setView("error");
    }
  }, [client, loadInfo]);

  // Step 2: existing session → straight in; otherwise the OTP step.
  useEffect(() => {
    if (!tokenReady) return;
    if (client.hasSession()) openWorkspace();
    else loadInfo();
  }, [tokenReady, client, openWorkspace, loadInfo]);

  const onAuthLost = useCallback(
    (code) => {
      setContext(null);
      if (code === "LINK_INVALID") {
        forgetLink();
        setView("invalid");
        return;
      }
      setNotice("For your safety, sessions end after 60 minutes. Please verify again — everything you saved is kept.");
      loadInfo();
    },
    [loadInfo],
  );

  const signOut = async () => {
    setSigningOut(true);
    try {
      await client.logout();
    } catch {
      // the session is forgotten locally either way
    } finally {
      setSigningOut(false);
      setContext(null);
      setView("signedOut");
    }
  };

  if (view === "ready" && context) {
    return (
      <Shell wide>
        <RegistrationWorkspace
          client={client}
          initialContext={context}
          onAuthLost={onAuthLost}
          headerRight={
            <button type="button" className={btnSecondary} onClick={signOut} disabled={signingOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> {signingOut ? "Signing out…" : "Sign out"}
            </button>
          }
        />
        <p className="mt-6 text-center text-[12px] text-gray-500">
          Your details are shared only with Bizpole for registering this company. Using a shared phone? Sign out when you're done.
        </p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="rounded-3xl bg-white p-5 shadow-xl ring-1 ring-black/5 sm:p-6">
        {view === "loading" && <Spinner label="Opening your link…" />}

        {STOP_VIEWS[view] && (
          <div className="py-4 text-center">
            <h1 className="text-[18px] font-semibold text-[#1E2746]">{STOP_VIEWS[view].title}</h1>
            <p className="mt-2 text-[14px] text-gray-700">{STOP_VIEWS[view].text}</p>
          </div>
        )}

        {view === "error" && (
          <Notice
            tone="error"
            title="We couldn't open your link"
            action={
              <button type="button" className={btnPrimary} onClick={() => (client.hasSession() ? openWorkspace() : loadInfo())}>
                Try again
              </button>
            }
          >
            {messageForError(error)}
          </Notice>
        )}

        {view === "otp" && info && (
          <>
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF8DC]">
                <ShieldCheck className="h-5 w-5 text-[#1E2746]" aria-hidden="true" />
              </span>
              <div>
                <h1 id="creg-link-title" className="text-[18px] font-semibold leading-snug text-[#1E2746]">
                  {info.person?.firstName ? `Hi ${info.person.firstName}, please verify it's you` : "Please verify it's you"}
                </h1>
                <p className="mt-1 text-[14px] text-gray-700">
                  Bizpole is registering{" "}
                  <strong className="font-semibold text-gray-900">{info.companyDisplayName || "a company"}</strong>
                  {info.dataEntry
                    ? " and needs your details and documents."
                    : " and needs you to review and sign its confirmation form."}{" "}
                  We'll send you a one-time code first so only you can open this.
                </p>
              </div>
            </div>
            {notice && (
              <Notice tone="info" className="mb-4">
                {notice}
              </Notice>
            )}
            <OtpPanel
              headingId="creg-link-title"
              channels={Array.isArray(info.channels) ? info.channels : []}
              onSend={async (channel) => {
                try {
                  return await client.sendLinkOtp(channel);
                } catch (err) {
                  if (stopFor(err)) return null;
                  throw err;
                }
              }}
              onVerify={async (channel, otp) => {
                try {
                  return await client.verifyLinkOtp(channel, otp);
                } catch (err) {
                  if (stopFor(err)) return null;
                  throw err;
                }
              }}
              onVerified={(res) => {
                if (!res) return;
                setNotice("");
                openWorkspace();
              }}
            />
            {info.expiresAt && (
              <p className="mt-5 text-center text-[12px] text-gray-500">This link works until {formatDate(info.expiresAt)}.</p>
            )}
          </>
        )}
      </div>
      <p className="mt-4 text-center text-[12px] text-gray-500">
        Didn't expect this? You can ignore it, or call Bizpole on +91 95399 95533.
      </p>
    </Shell>
  );
}
