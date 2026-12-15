// 6-digit OTP entry: an inline panel (link landing) and a dialog (verify a person's contact).
// Contract §14.6: code goes only to the contact on record, 10 min validity, 60 s between sends,
// 5 wrong tries burn the code (OTP_LOCKED), RATE_LIMITED carries data.retryAfterSeconds.
// - One input with autocomplete="one-time-code" so phones can fill the SMS code.
// - Nothing is sent until the user taps "Send code" (link previews must not trigger SMS).
// - The code is never stored or put in a URL.
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Mail, MessageSquare, X } from "lucide-react";
import { messageForError } from "../../api/CompanyRegistrationApi";
import { btnLink, btnPrimary, btnSecondary, inputCls } from "./CregUi";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const CHANNEL_LABEL = { sms: "SMS to mobile", email: "E-mail" };
/** 45 → "45s", 900 → "15 min", 86400 → "24 h". */
const fmtWait = (s) => (s < 120 ? `${s}s` : s < 7200 ? `${Math.ceil(s / 60)} min` : `${Math.ceil(s / 3600)} h`);

/**
 * @param channels [{ channel: "sms" | "email", sentTo: "******0001" }]
 * @param onSend   async (channel) => OTP send response { sentTo, expiresInSeconds, resendAfterSeconds }
 * @param onVerify async (channel, otp) => any; throws CregApiError on a wrong / expired code
 */
export function OtpPanel({ channels, onSend, onVerify, onVerified, headingId, intro }) {
  const usable = (channels || []).filter((c) => c && (c.channel === "sms" || c.channel === "email"));
  const [channel, setChannel] = useState(usable[0]?.channel || "");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [validMin, setValidMin] = useState(10);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const inputRef = useRef(null);
  const sent = Boolean(sentTo);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = async () => {
    if (sending || cooldown > 0 || !channel) return;
    setSending(true);
    setError("");
    try {
      const res = await onSend(channel);
      setSentTo(res?.sentTo || usable.find((c) => c.channel === channel)?.sentTo || "your contact");
      setValidMin(Math.max(1, Math.round((Number(res?.expiresInSeconds) || 600) / 60)));
      setCooldown(Number(res?.resendAfterSeconds) > 0 ? Number(res.resendAfterSeconds) : RESEND_SECONDS);
      setCode("");
      setTimeout(() => inputRef.current?.focus(), 0);
    } catch (err) {
      const wait = Number(err?.data?.retryAfterSeconds);
      if (wait > 0) setCooldown(Math.ceil(wait));
      setError(messageForError(err));
    } finally {
      setSending(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (verifying) return;
    if (code.length !== OTP_LENGTH) {
      setError(`Enter the ${OTP_LENGTH}-digit code.`);
      inputRef.current?.focus();
      return;
    }
    setVerifying(true);
    setError("");
    try {
      const res = await onVerify(channel, code);
      onVerified?.(res);
    } catch (err) {
      setCode("");
      const left = Number(err?.data?.attemptsLeft);
      let msg = messageForError(err);
      if (err.code === "OTP_INVALID" && Number.isFinite(left)) {
        msg = left > 0 ? `${msg} ${left} attempt${left === 1 ? "" : "s"} left.` : CODE_LOCKED_MSG;
      }
      if (err.code === "OTP_LOCKED" || err.code === "OTP_EXPIRED" || (err.code === "OTP_INVALID" && left === 0)) {
        setSentTo("");
      }
      setError(msg);
      inputRef.current?.focus();
    } finally {
      setVerifying(false);
    }
  };

  if (!usable.length) {
    return (
      <p role="alert" className="rounded-xl bg-amber-50 p-3 text-[14px] text-amber-900 ring-1 ring-amber-200">
        We don't have a mobile number or e-mail on record to send a code to. Please ask your Bizpole contact to update your
        contact details.
      </p>
    );
  }

  return (
    <form onSubmit={verify} noValidate aria-labelledby={headingId}>
      {intro && <p className="mb-3 text-[14px] text-gray-700">{intro}</p>}

      {usable.length > 1 && !sent && (
        <fieldset className="mb-3">
          <legend className="mb-2 text-[14px] font-medium text-gray-800">Where should we send the code?</legend>
          <div className="grid gap-2">
            {usable.map((c) => {
              const Icon = c.channel === "sms" ? MessageSquare : Mail;
              const checked = channel === c.channel;
              return (
                <label
                  key={c.channel}
                  className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition focus-within:ring-2 focus-within:ring-[#F3C625] ${
                    checked ? "border-[#E0AE00] bg-[#FFF8DC]" : "border-gray-200 bg-white hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="creg-otp-channel"
                    value={c.channel}
                    checked={checked}
                    onChange={() => setChannel(c.channel)}
                    className="h-4 w-4 accent-[#1E2746]"
                  />
                  <Icon className="h-5 w-5 text-gray-600" aria-hidden="true" />
                  <span className="text-[14px] text-gray-800">
                    {CHANNEL_LABEL[c.channel]} <span className="font-mono text-gray-600">{c.sentTo}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <p className="text-[14px] text-gray-700" aria-live="polite">
        {sent
          ? `We sent a ${OTP_LENGTH}-digit code to ${sentTo}. It is valid for ${validMin} minutes.`
          : usable.length === 1
            ? `We'll send a ${OTP_LENGTH}-digit code by ${CHANNEL_LABEL[usable[0].channel].toLowerCase()} ${usable[0].sentTo}.`
            : ""}
      </p>

      {!sent ? (
        <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={send} disabled={sending || cooldown > 0 || !channel}>
          {sending ? "Sending…" : cooldown > 0 ? `Send code (wait ${fmtWait(cooldown)})` : "Send code"}
        </button>
      ) : (
        <>
          <label htmlFor="creg-otp" className="mt-4 block text-[14px] font-medium text-gray-800">
            Verification code
          </label>
          <input
            ref={inputRef}
            id="creg-otp"
            name="one-time-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={OTP_LENGTH}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH));
              if (error) setError("");
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "creg-otp-err" : undefined}
            className={`${inputCls(!!error)} mt-1 text-center font-mono text-[22px] tracking-[0.5em]`}
          />
        </>
      )}

      {error && (
        <p id="creg-otp-err" role="alert" className="mt-2 text-[13px] font-medium text-red-700">
          {error}
        </p>
      )}

      {sent && (
        <>
          <button type="submit" className={`${btnPrimary} mt-4 w-full`} disabled={verifying || code.length !== OTP_LENGTH}>
            {verifying ? "Checking…" : "Verify"}
          </button>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] text-gray-600">
            {cooldown > 0 ? (
              <span>You can ask for a new code in {fmtWait(cooldown)}</span>
            ) : (
              <button type="button" className={btnLink} onClick={send} disabled={sending}>
                {sending ? "Sending…" : "Send a new code"}
              </button>
            )}
            {usable.length > 1 && (
              <button
                type="button"
                className={btnLink}
                onClick={() => {
                  setSentTo("");
                  setCode("");
                  setError("");
                }}
              >
                Use the other option
              </button>
            )}
          </div>
        </>
      )}
    </form>
  );
}

const CODE_LOCKED_MSG = "Too many wrong attempts. Please ask for a new code.";

/** Dialog wrapper for verifying one person's mobile or e-mail. */
export default function OtpDialog({ open, title, channels, onSend, onVerify, onVerified, onClose, intro }) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-[60]">
      <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-4">
        <DialogPanel className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
          <div className="mb-3 flex items-start justify-between gap-3">
            <DialogTitle id="creg-otp-title" className="text-[17px] font-semibold text-[#1E2746]">
              {title}
            </DialogTitle>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-m-1 flex h-[44px] w-[44px] items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {open && (
            <OtpPanel
              headingId="creg-otp-title"
              channels={channels}
              onSend={onSend}
              onVerify={onVerify}
              onVerified={onVerified}
              intro={intro}
            />
          )}
          <button type="button" className={`${btnSecondary} mt-3 w-full sm:hidden`} onClick={onClose}>
            Cancel
          </button>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
