// "Payment in progress" for the customer portal's Pay Balance buttons.
//
// A payment link can be open on several phones / for several people. Once this
// browser opens an Easebuzz checkout, Pay stays disabled for HOLD_SECONDS
// ("Payment in progress – check your UPI app"); a checkout opened elsewhere is
// reported by GET /quote-payment-status/:quoteId. The server (POST /initiate)
// asks Easebuzz before it lets a new payment start, and answers
// PAYMENT_ALREADY_RECEIVED / PAYMENT_IN_PROGRESS / PAYMENT_STATUS_UNKNOWN
// otherwise — those messages are shown as they come.
import { useEffect, useState } from "react";
import axiosInstance from "../api/axiosInstance";

export const HOLD_SECONDS = 180;
const key = (quoteId) => `bizpole.payInProgress.quote.${quoteId}`;

export function markCheckoutStarted(quoteId) {
  try {
    localStorage.setItem(key(quoteId), String(Date.now()));
  } catch {
    /* private mode — the server guard still applies */
  }
}

export function ownHoldSecondsLeft(quoteId) {
  try {
    const at = Number(localStorage.getItem(key(quoteId)));
    if (!at) return 0;
    return Math.max(0, Math.ceil((at + HOLD_SECONDS * 1000 - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

export const fmtWait = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Is an online checkout open on this quote (maybe someone else's)? Never throws. */
export async function fetchCheckoutStatus(quoteId) {
  try {
    const { data } = await axiosInstance.get(`/quote-payment-status/${quoteId}`);
    return { open: Boolean(data?.checkoutInProgress), secondsLeft: Number(data?.checkoutSecondsLeft) || 0 };
  } catch {
    return { open: false, secondsLeft: 0 };
  }
}

/** { holdLeft, othersPaying, startedHere(), refresh() } for one quote. */
export function usePaymentInProgress(quoteId) {
  const [holdLeft, setHoldLeft] = useState(0);
  const [othersPaying, setOthersPaying] = useState(false);

  const refresh = async () => {
    if (!quoteId) return;
    setHoldLeft(ownHoldSecondsLeft(quoteId));
    const st = await fetchCheckoutStatus(quoteId);
    setOthersPaying(st.open);
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteId]);

  useEffect(() => {
    if (holdLeft <= 0) return;
    const t = setInterval(() => setHoldLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [holdLeft > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const startedHere = () => {
    if (!quoteId) return;
    markCheckoutStarted(quoteId);
    setHoldLeft(HOLD_SECONDS);
    setOthersPaying(false);
  };

  return { holdLeft, othersPaying, startedHere, refresh };
}
