import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';

// One popup for every message on the pay pages (quote pay page, order pay link,
// My Orders, Associate Orders): a problem ("error"), a payment already in
// progress ("wait") or a payment already received ("paid"). The pages show no
// red/amber text lines.
const TONES = {
  error: {
    Icon: AlertCircle,
    iconClass: 'h-9 w-9 text-red-600',
    ring: 'bg-red-100',
    button: 'bg-gray-900 hover:bg-gray-800',
    title: 'Something needs your attention',
  },
  wait: {
    Icon: Clock,
    iconClass: 'h-9 w-9 text-amber-600',
    ring: 'bg-amber-100',
    button: 'bg-amber-500 hover:bg-amber-600',
    title: 'Payment in progress',
  },
  paid: {
    Icon: CheckCircle2,
    iconClass: 'h-9 w-9 text-green-600',
    ring: 'bg-green-100',
    button: 'bg-green-600 hover:bg-green-700',
    title: 'Payment already received',
  },
};

export default function PaymentNoticeDialog({ open, tone = 'error', title, message, note, onClose }) {
  if (!open) return null;
  const t = TONES[tone] || TONES.error;
  const { Icon } = t;
  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-notice-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${t.ring}`}>
          <Icon className={t.iconClass} />
        </div>
        <h2 id="payment-notice-title" className="text-lg font-semibold text-gray-900">
          {title || t.title}
        </h2>
        {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}
        {note && <p className="mt-2 text-xs text-gray-500">{note}</p>}
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className={`mt-5 w-full rounded-xl py-3 font-semibold text-white ${t.button}`}
        >
          OK
        </button>
      </div>
    </div>
  );
}
