// Small form / layout primitives for the company registration pages.
// Brand: yellow #F3C625 with navy #1E2746 text (≥ 4.5:1), Poppins (global).
// The site's root font-size is 13px, so tap targets use px (44px) and inputs use 16px text on
// phones (smaller text makes iOS zoom the page on focus).
import { useId } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";

export const inputCls = (hasError) =>
  `w-full min-h-[44px] rounded-lg border bg-white px-3 py-2 text-[16px] sm:text-[14px] text-gray-900 placeholder:text-gray-400 transition focus:outline-none focus:ring-2 focus:ring-[#F3C625] focus:border-[#E0AE00] disabled:bg-gray-50 disabled:text-gray-500 ${
    hasError ? "border-red-500" : "border-gray-300"
  }`;

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[#F3C625] px-5 text-[14px] font-semibold text-[#1E2746] shadow-sm transition hover:bg-[#E8B900] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E2746] disabled:cursor-not-allowed disabled:opacity-60";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-gray-300 bg-white px-4 text-[14px] font-medium text-gray-800 transition hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625] disabled:cursor-not-allowed disabled:opacity-60";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-red-200 bg-white px-4 text-[14px] font-medium text-red-700 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-60";
export const btnLink =
  "inline-flex items-center gap-1 rounded text-[14px] font-semibold text-[#1E2746] underline underline-offset-2 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625]";

/**
 * Label + control + hint + error, wired with ids for screen readers.
 * `children` is a render function receiving the a11y props for the control.
 */
export function Field({ label, required, hint, error, className = "", children }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`flex flex-col ${className}`}>
      <label htmlFor={id} className="mb-1 text-[14px] font-medium text-gray-800">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="mt-1 text-[12px] text-gray-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="mt-1 text-[12px] font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, value, onChange, error, hint, required, disabled, ...rest }) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      {(a11y) => (
        <input
          {...a11y}
          {...rest}
          disabled={disabled}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls(!!error)}
        />
      )}
    </Field>
  );
}

export function TextArea({ label, value, onChange, error, hint, required, disabled, rows = 4, maxLength, ...rest }) {
  const len = String(value ?? "").length;
  return (
    <Field
      label={label}
      required={required}
      hint={maxLength ? `${hint ? `${hint} ` : ""}${len}/${maxLength} characters` : hint}
      error={error}
    >
      {(a11y) => (
        <textarea
          {...a11y}
          {...rest}
          rows={rows}
          maxLength={maxLength}
          disabled={disabled}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls(!!error)} resize-y`}
        />
      )}
    </Field>
  );
}

export function SelectField({ label, value, onChange, options, error, hint, required, disabled, placeholder = "Select" }) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      {(a11y) => (
        <select
          {...a11y}
          disabled={disabled}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls(!!error)}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

const NOTICE_TONES = {
  info: { cls: "bg-sky-50 text-sky-900 ring-sky-200", Icon: Info },
  success: { cls: "bg-green-50 text-green-900 ring-green-200", Icon: CheckCircle2 },
  warning: { cls: "bg-amber-50 text-amber-900 ring-amber-200", Icon: AlertTriangle },
  error: { cls: "bg-red-50 text-red-900 ring-red-200", Icon: XCircle },
};

/** Inline message. Errors are announced immediately (role=alert), the rest politely. */
export function Notice({ tone = "info", title, children, action, className = "" }) {
  const { cls, Icon } = NOTICE_TONES[tone] || NOTICE_TONES.info;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex gap-3 rounded-xl p-3 ring-1 ${cls} ${className}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-[14px]">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
        {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

const CHIP_TONES = {
  gray: "bg-gray-100 text-gray-700",
  amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800",
  red: "bg-red-100 text-red-800",
  navy: "bg-[#1E2746] text-white",
};

export function Chip({ tone = "gray", children }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${CHIP_TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Spinner({ label = "Loading…", className = "" }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-3 py-12 text-gray-600 ${className}`}>
      <Loader2 className="h-7 w-7 animate-spin text-[#E0AE00]" aria-hidden="true" />
      <span className="text-[14px]">{label}</span>
    </div>
  );
}

/** White card used for each section of the workspace. */
export function Card({ title, subtitle, right, children, className = "", as: Tag = "section", headingLevel = 2 }) {
  const H = `h${headingLevel}`;
  return (
    <Tag className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-5 ${className}`}>
      {(title || right) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {title && <H className="text-[16px] font-semibold text-[#1E2746]">{title}</H>}
            {subtitle && <p className="mt-0.5 text-[13px] text-gray-600">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </Tag>
  );
}
