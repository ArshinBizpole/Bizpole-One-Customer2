// Review + sign the Client Confirmation Form (CCF), for the signed-in customer and for a
// director opening their link (contract §19). Same screen for both; the client decides the API.
//
// 1. Read the form: the PDF from a 60-second URL in a frame on tablets / computers; on phones
//    (which can't show a PDF inside a page reliably) an "Open the form" button.
// 2. Something wrong? "Request a correction" per section, with a short note.
// 3. Sign: draw the signature, tick "I confirm these details are correct", then a one-time code
//    to the signer's own verified contact → done.
//
// The server masks every PAN except the signer's own and re-checks the data fingerprint at the
// moment of signing (409 CCF_CHANGED). Nothing here stores the signature, the code or the URL.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, FileText, MessageSquareWarning, PenLine, RefreshCw } from "lucide-react";
import { messageForError, safeFileUrl } from "../../api/CompanyRegistrationApi";
import { useRegistration } from "../../components/companyRegistration/RegistrationContext";
import OtpDialog from "../../components/companyRegistration/OtpDialog";
import SignaturePad from "../../components/companyRegistration/SignaturePad";
import { Card, Chip, Notice, Spinner, btnPrimary, btnSecondary, inputCls } from "../../components/companyRegistration/CregUi";
import { formatDate } from "../../components/companyRegistration/cregLabels";

const NOTE_MAX = 1000;
const DEFAULT_CONSENT = "I confirm these details are correct";

/** Correction sections (server enum: company | shareholding | directors | other). */
function sectionsFor(entityType) {
  const llp = entityType === "LLP";
  return [
    { key: "company", label: "Company details", hint: "Name, registered office, business activity, company e-mail and phone." },
    {
      key: "shareholding",
      label: llp ? "Contribution" : "Capital & shareholding",
      hint: llp ? "Total contribution and each partner's share." : "Authorised and paid-up capital, and each shareholder's shares.",
    },
    {
      key: "directors",
      label: llp ? "Partners" : "Directors",
      hint: "Names, PAN, date of birth, father's name, address, contact, education and occupation.",
    },
    { key: "other", label: "Anything else", hint: "Something not covered above." },
  ];
}

const fmtDateTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
};

const fingerprint = (h) => (h && h.length > 12 ? `${h.slice(0, 8)}…${h.slice(-4)}` : h || "");

function useIsWide() {
  const query = "(min-width: 640px)";
  const [wide, setWide] = useState(() => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : true));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return wide;
}

export default function CcfReview({ postSign = false }) {
  const { client, ctx, authLost, refreshSoft, noteCcf, goTo } = useRegistration();
  const [view, setView] = useState(undefined); // undefined = loading, null = nothing sent yet
  const [loadError, setLoadError] = useState(null);
  const [changed, setChanged] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [justSigned, setJustSigned] = useState(null); // { name, at, complete }
  const seq = useRef(0);
  // Portal only: whose copy to show (own PAN in full) — one of myPersonIds. Null = server default.
  const viewAsRef = useRef(null);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoadError(null);
    try {
      const v = await client.getCcf(ctx.mode === "portal" ? viewAsRef.current ?? undefined : undefined);
      if (mine === seq.current) {
        setView(v);
        noteCcf?.(v); // keeps the nav badge / overview card in step
      }
    } catch (err) {
      if (mine !== seq.current) return;
      if (authLost(err)) return;
      if (err.code === "NOT_FOUND") {
        setView(null);
        noteCcf?.(null);
      }
      else setLoadError(err);
    }
  }, [client, authLost, noteCcf, ctx.mode]);

  const switchSigner = useCallback(
    (personId) => {
      viewAsRef.current = personId;
      load();
    },
    [load],
  );

  /** A sign / correction call found the form in another state: reload and say why. */
  const onStale = useCallback(
    (text) => {
      setStatusNote(text);
      load();
      refreshSoft();
    },
    [load, refreshSoft],
  );

  useEffect(() => {
    load();
  }, [load]);

  /** The form changed under the signer: show the notice, load the new version. */
  const onChanged = useCallback(() => {
    setChanged(true);
    setJustSigned(null);
    load();
    refreshSoft();
  }, [load, refreshSoft]);

  if (view === undefined && !loadError) return <Spinner label="Opening your confirmation form…" />;
  if (loadError) {
    return (
      <Notice
        tone="error"
        title="We couldn't open your confirmation form"
        action={
          <button type="button" className={btnPrimary} onClick={load}>
            Try again
          </button>
        }
      >
        {messageForError(loadError)}
      </Notice>
    );
  }
  if (!view || view.status === "void" || view.status === "draft") {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-7 w-7 shrink-0 text-[#E0AE00]" aria-hidden="true" />
          <div>
            <h3 className="text-[16px] font-semibold text-[#1E2746]">Your confirmation form isn't ready yet</h3>
            <p className="mt-1 text-[14px] text-gray-700">
              Once your details are complete, we prepare a Client Confirmation Form with everything that will be filed. We'll
              let you know when it's ready to check and sign.
            </p>
            {changed && (
              <p className="mt-2 text-[14px] text-amber-900">
                The details changed, so the earlier form was withdrawn. A new version will be sent to you.
              </p>
            )}
          </div>
        </div>
      </Card>
    );
  }

  const mySigners = view.signers.filter((s) => s.isYou);
  const iSigned = mySigners.length > 0 && mySigners.every((s) => s.signed);
  const canSign = view.status === "sent" && view.signAs.length > 0;
  const remaining = Math.max(0, (view.required || view.signers.length) - view.signedCount);

  return (
    <div className="flex flex-col gap-3">
      {changed && (
        <Notice tone="warning" title="The details changed">
          The details changed; please review the new version below before you sign.
        </Notice>
      )}
      {statusNote && !changed && <Notice tone="info">{statusNote}</Notice>}

      {justSigned ? (
        <SignedCard view={view} name={justSigned.name} at={justSigned.at} complete={justSigned.complete} isLink={ctx.mode === "link"} />
      ) : view.status === "signed" ? (
        <Notice tone="success" title="This form is signed">
          Every signature needed is in{view.signedCompleteAt ? ` (${fmtDateTime(view.signedCompleteAt)})` : ""}.
          {postSign ? "" : " Our team will now prepare the digital signatures and the filing."}
        </Notice>
      ) : view.status === "corrections_requested" ? (
        <Notice tone="info" title="A correction was requested">
          Thank you. Your Bizpole contact will fix it and send you an updated form to check. You don't need to sign this version.
          {ctx.editable && ctx.dataEntry ? " If the mistake is in your own details, you can also correct it now under “Your details”." : ""}
        </Notice>
      ) : view.status === "sent" && !canSign && !iSigned ? (
        <Notice tone="info" title="Waiting for signatures">
          {ctx.mode === "portal"
            ? "Each person who signs does so from the link Bizpole sent to them. You can still read the form and ask for a correction here."
            : "You don't need to sign this form. You can still read it and ask for a correction."}
        </Notice>
      ) : iSigned && !canSign ? (
        <Notice tone="success" title="You've signed this form">
          {!view.complete && remaining > 0
            ? `Waiting for ${remaining} more signature${remaining === 1 ? "" : "s"}.`
            : "Thank you. Nothing more is needed from you for now."}
        </Notice>
      ) : null}

      <Card
        title="Check your confirmation form"
        subtitle={`This is exactly what will be filed with the Ministry of Corporate Affairs.${view.version ? ` Version ${view.version}` : ""}${
          view.sentAt ? `, sent ${formatDate(view.sentAt)}` : ""
        }.`}
      >
        <PdfPanel client={client} view={view} authLost={authLost} />
        {view.dataHash && (
          <p className="mt-3 text-[12px] text-gray-500">
            Form fingerprint <span className="font-mono">{fingerprint(view.dataHash)}</span> — the same code is printed in the form's
            footer.
          </p>
        )}
      </Card>

      <SignersCard view={view} />

      {(view.canRequestCorrection || view.corrections.length > 0) && !justSigned && (
        <CorrectionsCard
          client={client}
          view={view}
          entityType={ctx.entityType}
          authLost={authLost}
          onSent={() => {
            setStatusNote("");
            load();
            refreshSoft(); // the stage goes back to CCF, which re-opens the details for editing
          }}
          onChanged={onChanged}
          onStale={onStale}
        />
      )}

      {canSign && !justSigned && (
        <SignCard
          client={client}
          view={view}
          isPortal={ctx.mode === "portal"}
          authLost={authLost}
          onChanged={onChanged}
          onStale={onStale}
          onSwitchSigner={switchSigner}
          onVerifyContact={ctx.dataEntry ? () => goTo("people") : null}
          onSigned={(name, at, complete, personId) => {
            setChanged(false);
            setStatusNote("");
            setJustSigned({ name, at, complete });
            // Show the signature at once; the reload below confirms it from the server.
            setView((prev) => {
              if (!prev || personId == null) return prev;
              let added = 0;
              const signers = prev.signers.map((s) => {
                if (s.personId !== personId || s.signed) return s;
                added += 1;
                return { ...s, signed: true, signedAt: at };
              });
              return {
                ...prev,
                signers,
                signedCount: prev.signedCount + added,
                complete: prev.complete || complete,
                signAs: prev.signAs.filter((s) => s.personId !== personId),
              };
            });
            load();
            refreshSoft();
          }}
        />
      )}
    </div>
  );
}

/* ── PDF ─────────────────────────────────────────────────────────────────── */

function PdfPanel({ client, view, authLost }) {
  const wide = useIsWide();
  const [url, setUrl] = useState(view.pdfUrl || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fetchUrl = useCallback(async () => {
    const d = await client.getCcfPdfUrl(view.ccfId, view.viewAs ?? undefined);
    const u = safeFileUrl(d?.url);
    if (!u) throw Object.assign(new Error("bad url"), { code: "SERVER_ERROR" });
    return u;
  }, [client, view.ccfId, view.viewAs]);

  const loadFrame = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setUrl(await fetchUrl());
    } catch (err) {
      if (!authLost(err)) setError(messageForError(err));
    } finally {
      setBusy(false);
    }
  }, [fetchUrl, authLost]);

  // Each GET of the view brings a fresh 60-second URL (the copy can change with viewAs / status).
  useEffect(() => {
    if (view.pdfUrl) setUrl(view.pdfUrl);
  }, [view.pdfUrl]);

  // Wide screens without a URL in the view: fetch one for the frame.
  useEffect(() => {
    if (wide && !view.pdfUrl) loadFrame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, view.ccfId]);

  /** Opens in a new tab without a popup block: open first, then point it at the fresh URL. */
  const openInTab = async () => {
    setError("");
    const win = window.open("", "_blank");
    try {
      const u = await fetchUrl();
      if (win) {
        win.opener = null;
        win.location.replace(u);
      } else window.location.assign(u);
    } catch (err) {
      if (win) win.close();
      if (!authLost(err)) setError(messageForError(err));
    }
  };

  const openBtn = (
    <button type="button" className={`${wide ? btnSecondary : btnPrimary} w-full sm:w-auto`} onClick={openInTab}>
      <ExternalLink className="h-4 w-4" aria-hidden="true" />
      {wide ? "Open in a new tab" : "Open the form"}
    </button>
  );

  return (
    <div>
      {wide ? (
        <div className="overflow-hidden rounded-xl ring-1 ring-gray-200">
          {busy && !url ? (
            <Spinner label="Loading the form…" />
          ) : url ? (
            <object key={url} data={url} type="application/pdf" aria-label="Client Confirmation Form (PDF)" className="block h-[70vh] min-h-[460px] w-full bg-gray-50">
              <div className="flex flex-col items-center gap-3 p-6 text-center text-[14px] text-gray-700">
                <p>Your browser can't show the form here.</p>
                {openBtn}
              </div>
            </object>
          ) : (
            <div className="p-6 text-center text-[14px] text-gray-600">The form isn't loaded.</div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-gray-50 p-5 text-center ring-1 ring-gray-200">
          <FileText className="h-8 w-8 text-gray-500" aria-hidden="true" />
          <p className="text-[14px] text-gray-700">Open the form to read it. It opens in your phone's PDF viewer, where you can also save it.</p>
          {openBtn}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[13px] font-medium text-red-700">
          {error}
        </p>
      )}
      {wide && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {openBtn}
          <button type="button" className={btnSecondary} onClick={loadFrame} disabled={busy}>
            <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />
            Reload the form
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Who signs ───────────────────────────────────────────────────────────── */

function SignersCard({ view }) {
  if (!view.signers.length) return null;
  const policyText =
    view.signPolicy === "one"
      ? "One signature from the people below completes the form."
      : "Everyone below needs to sign.";
  return (
    <Card title="Signatures" subtitle={policyText} headingLevel={3}>
      <ul className="divide-y divide-gray-100">
        {view.signers.map((s) => (
          <li key={s.personId ?? s.name} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span className="min-w-0 break-words text-[14px] text-gray-900">
              {s.name || "Director"}
              {s.isYou && <span className="text-gray-500"> (you)</span>}
            </span>
            {s.signed ? (
              <Chip tone="green">Signed{s.signedAt ? ` · ${formatDate(s.signedAt)}` : ""}</Chip>
            ) : (
              <Chip tone="amber">Not signed yet</Chip>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ── Corrections ─────────────────────────────────────────────────────────── */

function CorrectionsCard({ client, view, entityType, authLost, onSent, onChanged, onStale }) {
  const sections = useMemo(() => sectionsFor(entityType), [entityType]);
  const [openKey, setOpenKey] = useState(null);
  const [sentKey, setSentKey] = useState(null);
  const bySection = useMemo(() => {
    const m = {};
    view.corrections.forEach((c) => (m[c.section] = m[c.section] || []).push(c));
    return m;
  }, [view.corrections]);

  return (
    <Card
      title={view.canRequestCorrection ? "Is anything wrong?" : "Corrections you asked for"}
      subtitle={
        view.canRequestCorrection
          ? "Check each part of the form. If something needs to change, tell us here instead of signing."
          : "Your requests and what happened to them."
      }
      headingLevel={3}
    >
      <ul className="flex flex-col gap-2">
        {sections.map((sec) => {
          const list = bySection[sec.key] || [];
          const isOpen = openKey === sec.key;
          return (
            <li key={sec.key} className="rounded-xl ring-1 ring-gray-200">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-gray-900">{sec.label}</p>
                  <p className="text-[12px] text-gray-600">{sec.hint}</p>
                </div>
                {!isOpen && view.canRequestCorrection && (
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => {
                      setOpenKey(sec.key);
                      setSentKey(null);
                    }}
                    aria-label={`Request a correction: ${sec.label}`}
                  >
                    <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                    Request a correction
                  </button>
                )}
              </div>
              {sentKey === sec.key && !isOpen && (
                <p role="status" className="mx-3 mb-3 rounded-lg bg-green-50 px-3 py-2 text-[13px] text-green-900">
                  Sent. Your Bizpole contact will update the form and send you a new version.
                </p>
              )}
              {list.length > 0 && (
                <ul className="mx-3 mb-3 flex flex-col gap-1.5">
                  {list.map((c) => (
                    <li key={c.correctionId} className="rounded-lg bg-gray-50 px-3 py-2 text-[13px] text-gray-800">
                      <p className="whitespace-pre-wrap break-words">{c.text}</p>
                      <p className="mt-1 text-[12px] text-gray-500">
                        {c.resolved ? "Fixed by Bizpole" : `Sent ${formatDate(c.createdAt)} · waiting for Bizpole`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {isOpen && (
                <CorrectionForm
                  section={sec}
                  onCancel={() => setOpenKey(null)}
                  onSubmit={async (text) => {
                    try {
                      await client.requestCcfCorrection(view.ccfId, { section: sec.key, text });
                      setOpenKey(null);
                      setSentKey(sec.key);
                      onSent();
                      return null;
                    } catch (err) {
                      if (authLost(err)) return null;
                      if (err.code === "CCF_CHANGED") {
                        setOpenKey(null);
                        onChanged();
                        return null;
                      }
                      if (err.code === "INVALID_STATUS") {
                        setOpenKey(null);
                        onStale("This form can no longer be corrected here. We've loaded its latest status.");
                        return null;
                      }
                      return messageForError(err);
                    }
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function CorrectionForm({ section, onSubmit, onCancel }) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const t = text.trim();
    if (t.length < 5) {
      setError("Please say what should be changed.");
      ref.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    const msg = await onSubmit(t);
    setBusy(false);
    if (msg) setError(msg);
  };

  return (
    <form onSubmit={submit} noValidate className="border-t border-gray-100 p-3">
      <label htmlFor={id} className="mb-1 block text-[14px] font-medium text-gray-800">
        What should be changed in “{section.label}”?
      </label>
      <textarea
        ref={ref}
        id={id}
        rows={3}
        maxLength={NOTE_MAX}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError("");
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-err` : ""}`}
        className={`${inputCls(!!error)} resize-y`}
        placeholder="For example: my father's name is spelt Mohanan, not Mohan."
      />
      <p id={`${id}-hint`} className="mt-1 text-[12px] text-gray-500">
        A short note is enough. {text.length}/{NOTE_MAX} characters. Please don't type full ID numbers here.
      </p>
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-[13px] font-medium text-red-700">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={btnSecondary} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary} disabled={busy}>
          {busy ? "Sending…" : "Send to Bizpole"}
        </button>
      </div>
    </form>
  );
}

/* ── Sign ────────────────────────────────────────────────────────────────── */

function SignCard({ client, view, isPortal, authLost, onChanged, onStale, onSwitchSigner, onVerifyContact, onSigned }) {
  const padRef = useRef(null);
  const [signAsId, setSignAsId] = useState(() => {
    if (view.signAs.length === 1) return view.signAs[0].personId;
    return view.signAs.some((s) => s.personId === view.viewAs) ? view.viewAs : null;
  });
  const [hasInk, setHasInk] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [png, setPng] = useState(null);
  const [otpOpen, setOtpOpen] = useState(false);
  const consentId = useId();
  const padHintId = useId();
  const consentRef = useRef(null);
  const whoRef = useRef(null);

  const signer = view.signAs.find((s) => s.personId === signAsId) || null;
  // Portal: the view (and its verified channels) must be the chosen signer's copy.
  const viewReady = !isPortal || !signer || view.viewAs === signer.personId;
  const channels = viewReady ? view.signChannels : [];
  const noChannel = Boolean(signer) && viewReady && channels.length === 0;

  const start = (e) => {
    e.preventDefault();
    const next = {};
    if (!signer) next.who = "Choose who is signing.";
    if (signer && (!viewReady || noChannel)) return;
    if (!hasInk) next.pad = "Please draw your signature in the box.";
    if (!consent) next.consent = "Please tick the box to confirm the details.";
    let image = null;
    if (!next.pad) {
      try {
        image = padRef.current.toPng();
      } catch (err) {
        next.pad = err?.message === "TOO_LARGE" ? "The signature is too detailed. Please clear it and sign again." : "Please draw your signature in the box.";
      }
    }
    setErrors(next);
    if (next.who) return whoRef.current?.focus();
    if (next.pad) return;
    if (next.consent) return consentRef.current?.focus();
    setPng(image);
    setOtpOpen(true);
  };

  /** Shared handling for the OTP send / sign calls. Returns null when the dialog should just close. */
  const guard = async (fn) => {
    try {
      return await fn();
    } catch (err) {
      if (authLost(err)) {
        setOtpOpen(false);
        return null;
      }
      if (err.code === "CCF_CHANGED") {
        setOtpOpen(false);
        setPng(null);
        padRef.current?.clear();
        setConsent(false);
        onChanged();
        return null;
      }
      if (err.code === "ALREADY_SIGNED" || err.code === "NOT_A_SIGNER" || err.code === "INVALID_STATUS") {
        setOtpOpen(false);
        setPng(null);
        onStale(messageForError(err));
        return null;
      }
      if (err.code === "SIGNATURE_INVALID") {
        setOtpOpen(false);
        setPng(null);
        padRef.current?.clear();
        setErrors((x) => ({ ...x, pad: messageForError(err) }));
        return null;
      }
      if (err.code === "CONSENT_REQUIRED") {
        setOtpOpen(false);
        setConsent(false);
        setErrors((x) => ({ ...x, consent: messageForError(err) }));
        return null;
      }
      throw err;
    }
  };

  const personId = signer?.personId; // the link client never sends it

  return (
    <Card title="Sign the form" subtitle="Sign only after you've checked every part above." headingLevel={3}>
      <form onSubmit={start} noValidate className="flex flex-col gap-4">
        {view.signAs.length > 1 && (
          <fieldset>
            <legend className="mb-2 text-[14px] font-medium text-gray-800">Who is signing?</legend>
            <div className="grid gap-2 sm:grid-cols-2" ref={whoRef} tabIndex={-1}>
              {view.signAs.map((s) => (
                <label
                  key={s.personId}
                  className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 focus-within:ring-2 focus-within:ring-[#F3C625] ${
                    signAsId === s.personId ? "border-[#E0AE00] bg-[#FFF8DC]" : "border-gray-200 bg-white hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="creg-sign-as"
                    checked={signAsId === s.personId}
                    onChange={() => {
                      setSignAsId(s.personId);
                      setErrors((x) => ({ ...x, who: undefined }));
                      if (isPortal && view.viewAs !== s.personId) onSwitchSigner(s.personId);
                    }}
                    className="h-4 w-4 accent-[#1E2746]"
                  />
                  <span className="text-[14px] text-gray-900">{s.name || "Director"}</span>
                </label>
              ))}
            </div>
            <p className="mt-1 text-[12px] text-gray-500">Each person signs for themselves. The code goes to that person's own mobile or e-mail.</p>
            {errors.who && (
              <p role="alert" className="mt-1 text-[13px] font-medium text-red-700">
                {errors.who}
              </p>
            )}
          </fieldset>
        )}

        <div>
          <p id={padHintId} className="mb-2 text-[14px] font-medium text-gray-800">
            Your signature{signer?.name ? ` (${signer.name})` : ""}
          </p>
          <SignaturePad
            ref={padRef}
            label="Signature box"
            describedBy={padHintId}
            disabled={otpOpen}
            onChange={(ink) => {
              setHasInk(ink);
              if (ink) setErrors((x) => ({ ...x, pad: undefined }));
            }}
          />
          {errors.pad && (
            <p role="alert" className="mt-1 text-[13px] font-medium text-red-700">
              {errors.pad}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={consentId} className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl bg-gray-50 p-3 ring-1 ring-gray-200">
            <input
              ref={consentRef}
              id={consentId}
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked) setErrors((x) => ({ ...x, consent: undefined }));
              }}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? `${consentId}-err` : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#1E2746]"
            />
            <span className="text-[14px] text-gray-900">
              <span className="font-semibold">{DEFAULT_CONSENT}.</span>
              {view.consentText && view.consentText.trim() !== DEFAULT_CONSENT && (
                <span className="mt-1 block text-[13px] text-gray-700">{view.consentText}</span>
              )}
            </span>
          </label>
          {errors.consent && (
            <p id={`${consentId}-err`} role="alert" className="mt-1 text-[13px] font-medium text-red-700">
              {errors.consent}
            </p>
          )}
        </div>

        {signer && !viewReady && <p className="text-[13px] text-gray-600" aria-live="polite">Loading {signer.name || "this person"}'s copy…</p>}
        {noChannel && (
          <Notice
            tone="warning"
            title="Verify your e-mail or mobile first"
            action={
              onVerifyContact ? (
                <button type="button" className={btnSecondary} onClick={onVerifyContact}>
                  Go to {isPortal ? "People" : "Your details"}
                </button>
              ) : null
            }
          >
            {onVerifyContact
              ? "The signing code goes only to a verified e-mail or mobile number. Verify one, then come back to sign."
              : "The signing code goes only to a verified e-mail or mobile number. Please ask your Bizpole contact to verify your e-mail or mobile, then come back to sign."}
          </Notice>
        )}

        <div className="border-t border-gray-100 pt-4">
          <button type="submit" className={`${btnPrimary} w-full sm:w-auto`} disabled={otpOpen || (signer && (!viewReady || noChannel))}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Sign the form
          </button>
          <p className="mt-2 text-[12px] text-gray-500">Next, we'll send a one-time code to confirm it's you.</p>
        </div>
      </form>

      <OtpDialog
        open={otpOpen}
        title="Confirm your signature"
        intro="Enter the code to sign. Your signature, the time and this form's fingerprint are recorded on the signed copy."
        channels={channels}
        onClose={() => setOtpOpen(false)}
        onSend={(channel) => guard(() => client.sendSignOtp(view.ccfId, { personId, channel }))}
        onVerify={(channel, otp) =>
          guard(() => client.signCcf(view.ccfId, { personId, channel, otp, signaturePng: png, consent: true }))
        }
        onVerified={(res) => {
          if (!res) return;
          setOtpOpen(false);
          setPng(null);
          onSigned(signer?.name || "", res?.signedAt || new Date().toISOString(), Boolean(res?.complete), res?.personId ?? signer?.personId ?? null);
        }}
      />
    </Card>
  );
}

function SignedCard({ view, name, at, complete, isLink }) {
  const done = complete || view.complete;
  const remaining = Math.max(0, (view.required || view.signers.length) - view.signedCount);
  return (
    <Card>
      <div className="flex flex-col items-center py-4 text-center" role="status">
        <CheckCircle2 className="h-12 w-12 text-green-600" aria-hidden="true" />
        <h3 className="mt-3 text-[18px] font-semibold text-[#1E2746]">Thank you{name ? `, ${name}` : ""}. You've signed.</h3>
        <p className="mt-1 max-w-md text-[14px] text-gray-700">
          Signed on {fmtDateTime(at)}.{" "}
          {done
            ? "Every signature needed is in. Our team will now prepare the digital signatures and the filing."
            : `We're waiting for ${remaining} more signature${remaining === 1 ? "" : "s"}.`}
        </p>
        {isLink && <p className="mt-3 text-[13px] text-gray-600">You can close this page now. On a shared phone, sign out first.</p>}
      </div>
    </Card>
  );
}
