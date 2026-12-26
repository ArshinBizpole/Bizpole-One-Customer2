import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import bizpoleLogo from "../../assets/images/logoofbizpole.png";
import PaymentNoticeDialog from "../../components/PaymentNoticeDialog";

const apiUrl = import.meta.env.VITE_API_BASE_URL;

// Public page behind a shareable order payment link (/order-pay/:token).
// Port of admin Bizpole-One-Client pages/Orders/OrderPayLink.tsx — the server
// builds these links from FRONTEND_URL, i.e. this customer site.
// Shows the order's balance; "Pay" asks the server for a fresh Easebuzz
// checkout, so the link itself stays valid for 3 hours.

const fmt = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const pad = (n) => String(n).padStart(2, "0");
const fmtCountdown = (s) =>
  `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;

const STATUS_VIEW = {
  paid: {
    icon: "✓",
    title: "Payment received",
    text: "Thank you! This payment has already been received.",
    tone: "bg-green-50 text-green-700 ring-green-200",
  },
  cancelled: {
    icon: "!",
    title: "Link cancelled",
    text: "This payment link has been cancelled. Please contact your relationship manager.",
    tone: "bg-gray-50 text-gray-700 ring-gray-200",
  },
  expired: {
    icon: "⏱",
    title: "Link expired",
    text: "This payment link has expired. Please contact your relationship manager for a new one.",
    tone: "bg-gray-50 text-gray-700 ring-gray-200",
  },
};

const LockIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path strokeLinecap="round" d="M8 11V7a4 4 0 018 0v4" />
  </svg>
);

// After the server says a payment is already in progress (an earlier checkout
// on this link is still open), wait this long before "Check again".
const IN_PROGRESS_WAIT_SECONDS = 60;
const fmtWait = (s) => `${Math.floor(s / 60)}:${pad(s % 60)}`;

const OrderPayLink = () => {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  // Server refused a new checkout: a payment on this link is in progress
  // (message shown as sent) / already received (popup).
  const [inProgress, setInProgress] = useState(null);
  const [waitLeft, setWaitLeft] = useState(0);
  const [alreadyPaidMessage, setAlreadyPaidMessage] = useState(null);
  // Every message is a popup (no red/amber text on the page).
  const [errorOpen, setErrorOpen] = useState(false);
  const [showWait, setShowWait] = useState(false);
  const [closedPopup, setClosedPopup] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`${apiUrl}/order-pay-link/${token}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setInfo(data);
          setSecondsLeft(Number(data.secondsLeft) || 0);
        } else {
          setError(data.message || "This payment link is not valid.");
          setErrorOpen(true);
        }
      })
      .catch(() => {
        setError("Could not load this payment link.");
        setErrorOpen(true);
      })
      .finally(() => setLoading(false));
  }, [token]);

  // Live countdown; the link turns expired on screen when it reaches zero.
  const isActive = info?.status === "active";
  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setInfo((prev) => (prev ? { ...prev, status: "expired" } : prev));
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isActive]);

  // "Check again" countdown after an in-progress answer.
  useEffect(() => {
    if (waitLeft <= 0) return;
    const id = setInterval(() => setWaitLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [waitLeft > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  // Link cancelled / expired (on load or when the countdown runs out).
  const linkStatus = info?.status;
  useEffect(() => {
    if (linkStatus === "cancelled" || linkStatus === "expired") setClosedPopup(true);
  }, [linkStatus]);

  const handlePay = async () => {
    if (paying || waitLeft > 0) return;
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/order-pay-link/${token}/pay`, { method: "POST" });
      const data = await res.json();
      if (data.success && data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }
      // Paid already (e.g. from another phone): popup, and the link shows paid.
      if (data.code === "PAYMENT_ALREADY_RECEIVED" || data.status === "paid") {
        setInProgress(null);
        setAlreadyPaidMessage(data.message || "");
        if (info) setInfo({ ...info, status: "paid" });
        setPaying(false);
        return;
      }
      // An earlier checkout on this link is still open / could not be checked:
      // the link stays usable — say so and let them check again shortly.
      if (data.code === "PAYMENT_IN_PROGRESS" || data.code === "PAYMENT_STATUS_UNKNOWN" || data.status === "in_progress") {
        setInProgress(data.message || "A payment for this order is already in progress. Please don't pay again.");
        setWaitLeft(IN_PROGRESS_WAIT_SECONDS);
        setShowWait(true);
        setPaying(false);
        return;
      }
      if (data.status && STATUS_VIEW[data.status] && info) setInfo({ ...info, status: data.status });
      setError(data.message || "Could not start the payment. Please try again.");
      // A link that just turned cancelled / expired gets that popup instead.
      setErrorOpen(data.status !== "cancelled" && data.status !== "expired");
    } catch {
      setError("We couldn't reach the payment gateway. Please try again.");
      setErrorOpen(true);
    }
    setPaying(false);
  };

  const urgent = secondsLeft > 0 && secondsLeft < 15 * 60;
  const closedView = info && info.status !== "active" ? STATUS_VIEW[info.status] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF8DC] via-white to-[#FFF1EE] flex justify-center px-4 py-8 sm:py-12 font-poppins">
      <PaymentNoticeDialog
        open={alreadyPaidMessage !== null}
        tone="paid"
        message={alreadyPaidMessage || "A payment for this order has already been received. No new payment is needed."}
        note="Please don't pay again."
        onClose={() => setAlreadyPaidMessage(null)}
      />
      <PaymentNoticeDialog
        open={showWait && isActive && !!inProgress}
        tone="wait"
        title="A payment for this order is already in progress"
        message={inProgress}
        note={waitLeft > 0 ? `You can check again in ${fmtWait(waitLeft)}.` : undefined}
        onClose={() => setShowWait(false)}
      />
      <PaymentNoticeDialog
        open={errorOpen && !!error}
        tone="error"
        title="Payment"
        message={error}
        onClose={() => setErrorOpen(false)}
      />
      <PaymentNoticeDialog
        open={closedPopup && !!closedView && alreadyPaidMessage === null}
        tone="error"
        title={closedView?.title}
        message={closedView?.text}
        onClose={() => setClosedPopup(false)}
      />
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-6">
          <img src={bizpoleLogo} alt="Bizpole" className="h-12 sm:h-14 object-contain mix-blend-multiply" />
        </div>

        <div className="bg-white rounded-3xl shadow-xl ring-1 ring-black/5 overflow-hidden">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-16 text-gray-500">
              <div className="w-8 h-8 border-4 border-[#F3C625] border-t-transparent rounded-full animate-spin" />
              Loading your payment details…
            </div>
          )}

          {!loading && !info && (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-2xl font-bold">!</div>
              <div className="font-semibold text-gray-800">This payment link can't be opened.</div>
            </div>
          )}

          {info && (
            <>
              {/* Amount hero */}
              <div className="relative bg-[#F3C625] px-6 pt-6 pb-8 text-[#1E2746] overflow-hidden">
                <div className="absolute -right-10 -top-12 w-40 h-40 rounded-full bg-white/25" />
                <div className="absolute right-10 -bottom-10 w-24 h-24 rounded-full bg-[#EF6A5B]/25" />
                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#1E2746]/70">Balance Payment</span>
                    {info.orderCode && (
                      <span className="text-xs font-bold bg-[#1E2746] text-[#F3C625] rounded-full px-3 py-1">{info.orderCode}</span>
                    )}
                  </div>
                  <div className="mt-3 text-4xl font-extrabold tracking-tight">{fmt(info.amount)}</div>
                  {(info.companyName || info.customerName) && (
                    <div className="mt-1 text-sm font-medium text-[#1E2746]/80">for {info.companyName || info.customerName}</div>
                  )}
                </div>
              </div>

              <div className="p-6">
                {isActive && (
                  <div
                    className={`-mt-10 relative mb-5 mx-auto w-fit flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-md ring-1 ${
                      urgent ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-white text-[#1E2746] ring-gray-200"
                    }`}
                  >
                    <span>⏱ Link expires in</span>
                    <span className="font-mono tabular-nums">{fmtCountdown(secondsLeft)}</span>
                  </div>
                )}

                {info.services.length > 0 && (
                  <div className="mb-5">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Services</div>
                    <div className="divide-y divide-gray-100 rounded-2xl bg-gray-50/70 ring-1 ring-gray-100">
                      {info.services.map((s, i) => (
                        <div key={i} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                          <span className="text-gray-700">{s.name}</span>
                          <span className="font-semibold text-gray-900 whitespace-nowrap">{fmt(s.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {info.order && (
                  <div className="grid grid-cols-3 gap-2 mb-6 text-center">
                    <div className="rounded-xl bg-gray-50 px-2 py-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Order Total</div>
                      <div className="mt-1 text-sm font-bold text-gray-900">{fmt(info.order.total)}</div>
                    </div>
                    <div className="rounded-xl bg-green-50 px-2 py-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-green-600">Paid</div>
                      <div className="mt-1 text-sm font-bold text-green-700">{fmt(info.order.received)}</div>
                    </div>
                    <div className="rounded-xl bg-[#FFF8DC] px-2 py-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Balance</div>
                      <div className="mt-1 text-sm font-bold text-[#1E2746]">{fmt(info.order.pending)}</div>
                    </div>
                  </div>
                )}

                {isActive ? (
                  <>
                    <button
                      onClick={handlePay}
                      disabled={paying || waitLeft > 0}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#F3C625] hover:bg-[#E5B714] active:scale-[0.99] disabled:opacity-60 text-[#1E2746] font-extrabold text-base shadow-lg shadow-yellow-500/30 transition"
                    >
                      {paying ? (
                        <>
                          <span className="w-5 h-5 border-[3px] border-[#1E2746] border-t-transparent rounded-full animate-spin" />
                          Opening secure payment…
                        </>
                      ) : inProgress ? (
                        <>
                          <LockIcon />
                          {waitLeft > 0 ? `Please wait ${fmtWait(waitLeft)}` : "Check again"}
                        </>
                      ) : (
                        <>
                          <LockIcon />
                          Pay {fmt(info.amount)}
                        </>
                      )}
                    </button>
                    <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-gray-500">
                      {["UPI", "Cards", "Net Banking", "Wallets"].map((m) => (
                        <span key={m} className="rounded-full bg-gray-100 px-3 py-1">{m}</span>
                      ))}
                    </div>
                  </>
                ) : (
                  closedView && (
                    <div className={`rounded-2xl px-5 py-5 text-center ring-1 ${closedView.tone}`}>
                      <div className="text-2xl mb-1">{closedView.icon}</div>
                      <div className="font-bold">{closedView.title}</div>
                      <div className="text-sm mt-1 opacity-90">{closedView.text}</div>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-gray-500">
          <LockIcon />
          <span>100% secure payment powered by Easebuzz</span>
        </div>
      </div>
    </div>
  );
};

export default OrderPayLink;
