// Where the registration is. Phones: "Step 2 of 8" + bar + the current step's text.
// Wider screens: the full step row. NAME_ONLY registrations show only the name step.
// Review (3) and Sign (4) open the "Review & sign" section when `onReviewSign` is given.
import { Check } from "lucide-react";
import { STAGES, stageIndex } from "./cregLabels";

const REVIEW_SIGN = new Set(["CCF", "SIGN"]);

export default function StageProgress({ stage, scope, onReviewSign = null, awaitingSignature = false }) {
  const steps = scope === "NAME_ONLY" ? STAGES.filter((s) => s.code === "NAME" || s.code === "DONE") : STAGES;
  let current = steps.findIndex((s) => s.code === String(stage || "").toUpperCase());
  if (current < 0) current = Math.max(0, stageIndex(stage));
  const done = steps[current]?.code === "DONE";
  const pct = steps.length > 1 ? Math.round((current / (steps.length - 1)) * 100) : 0;
  const cur = steps[current] || steps[0];

  return (
    <div>
      {/* Phone */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px] font-medium text-gray-600">
            Step {current + 1} of {steps.length}
          </p>
          <p className="text-[14px] font-semibold text-[#1E2746]">{cur.label}</p>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200"
          role="progressbar"
          aria-label="Registration progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-valuetext={`Step ${current + 1} of ${steps.length}: ${cur.label}`}
        >
          <div className="h-full rounded-full bg-[#F3C625] transition-all" style={{ width: `${Math.max(pct, 6)}%` }} />
        </div>
        {onReviewSign && REVIEW_SIGN.has(cur.code) && (
          <button
            type="button"
            onClick={onReviewSign}
            className="mt-2 inline-flex min-h-[44px] items-center rounded-lg px-1 text-[14px] font-semibold text-[#1E2746] underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625]"
          >
            {awaitingSignature ? "Review and sign your form" : "See your confirmation form"}
          </button>
        )}
      </div>

      {/* Tablet / desktop */}
      <ol className="hidden sm:flex items-start" aria-label="Registration progress">
        {steps.map((s, i) => {
          const isDone = i < current || (done && i === current);
          const isCurrent = i === current && !done;
          return (
            <li key={s.code} className="relative flex flex-1 flex-col items-center text-center" aria-current={isCurrent ? "step" : undefined}>
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute right-1/2 top-[14px] h-0.5 w-full ${i <= current ? "bg-[#F3C625]" : "bg-gray-200"}`}
                />
              )}
              <span
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold ring-4 ring-white ${
                  isDone ? "bg-[#F3C625] text-[#1E2746]" : isCurrent ? "bg-[#1E2746] text-white" : "bg-gray-200 text-gray-600"
                }`}
              >
                {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
              </span>
              {onReviewSign && REVIEW_SIGN.has(s.code) ? (
                <button
                  type="button"
                  onClick={onReviewSign}
                  className={`mt-1 min-h-[32px] rounded px-1 text-[12px] leading-tight underline decoration-dotted underline-offset-2 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625] ${
                    isCurrent ? "font-semibold text-[#1E2746]" : "text-gray-700"
                  }`}
                >
                  {s.short}
                  <span className="sr-only">
                    {isDone ? " (done)" : isCurrent ? " (current step)" : ""} — open the confirmation form
                  </span>
                </button>
              ) : (
                <span className={`mt-1.5 px-1 text-[12px] leading-tight ${isCurrent ? "font-semibold text-[#1E2746]" : "text-gray-600"}`}>
                  {s.short}
                  <span className="sr-only">{isDone ? " (done)" : isCurrent ? " (current step)" : ""}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
