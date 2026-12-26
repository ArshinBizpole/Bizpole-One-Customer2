import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, ArrowRight } from "lucide-react";
import { LAUNCH_OFFER } from "./landingData";

const DISMISS_KEY = "offerBarDismissed";
const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

const timeLeft = (endsAt) => {
  if (!endsAt) return null;
  const ms = new Date(endsAt).getTime() - Date.now();
  if (!Number.isFinite(ms)) return null;
  if (ms <= 0) return { over: true };
  const s = Math.floor(ms / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
};

// Black strip above the home navbar: launch offer, optional countdown, close.
export default function OfferBar() {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(() => sessionStorage.getItem(DISMISS_KEY) === "1");
  const [left, setLeft] = useState(() => timeLeft(LAUNCH_OFFER.endsAt));

  useEffect(() => {
    if (!LAUNCH_OFFER.endsAt || hidden) return;
    const t = setInterval(() => setLeft(timeLeft(LAUNCH_OFFER.endsAt)), 1000);
    return () => clearInterval(t);
  }, [hidden]);

  if (!LAUNCH_OFFER.enabled || hidden || left?.over) return null;

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setHidden(true);
  };

  return (
    <div className="relative z-[55] bg-black text-white">
      <div className="mx-auto flex min-h-10 max-w-[1440px] items-center gap-3 px-4 py-2 sm:px-6 lg:px-10">
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] sm:text-[13px]">
          <span aria-hidden="true">🔥</span>
          <span className="font-semibold text-[#F5C518]">{LAUNCH_OFFER.text.split("!")[0]}!</span>
          <span className="hidden md:inline text-white/85">{LAUNCH_OFFER.text.split("!").slice(1).join("!").trim()}</span>
          <button
            type="button"
            onClick={() => navigate(LAUNCH_OFFER.to)}
            className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-white/25 transition"
          >
            {LAUNCH_OFFER.cta} <ArrowRight className="h-3 w-3" />
          </button>
        </p>

        {left && !left.over && (
          <div className="hidden sm:flex items-center gap-1.5 text-[11px]" aria-label="Time left on the offer">
            <span className="text-white/80">Time left:</span>
            {[left.d, left.h, left.m, left.s].map((v, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span className="text-white/40">:</span>}
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-semibold tabular-nums text-[#F5C518]">{pad(v)}</span>
              </span>
            ))}
          </div>
        )}

        <button type="button" onClick={close} aria-label="Close offer" className="flex-none rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
