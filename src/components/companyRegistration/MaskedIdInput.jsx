// Write-only input for PAN / Aadhaar / passport.
// The saved value is never sent to the browser (the server returns only `masked`), so the field
// shows the masked value and a "Change" button; a new value is typed fresh and sent once.
// Never pre-filled, never stored, autocomplete off.
import { Field, btnLink, inputCls } from "./CregUi";

export const ID_RULES = {
  pan: {
    label: "PAN",
    re: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    message: "PAN has 10 characters: 5 letters, 4 numbers, 1 letter (e.g. ABCDE1234F).",
    clean: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10),
    inputMode: "text",
    placeholder: "ABCDE1234F",
  },
  aadhaar: {
    label: "Aadhaar number",
    re: /^[0-9]{12}$/,
    message: "Aadhaar has 12 digits.",
    clean: (v) => v.replace(/\D/g, "").slice(0, 12),
    inputMode: "numeric",
    placeholder: "12-digit number",
  },
  passport: {
    label: "Passport number",
    re: /^[A-Z0-9]{6,12}$/,
    message: "Passport number has 6 to 12 letters or numbers.",
    clean: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12),
    inputMode: "text",
    placeholder: "",
  },
};

/** "" when empty or valid, otherwise the message. */
export const idError = (kind, value) => (value && !ID_RULES[kind].re.test(value) ? ID_RULES[kind].message : "");

/**
 * @param saved   `{ present, masked }` from the server
 * @param value   the new value being typed ("" = unchanged)
 * @param editing whether the input is open
 */
export default function MaskedIdInput({ kind, saved, value, onChange, editing, onEditingChange, error, required, disabled, hint }) {
  const rule = ID_RULES[kind];
  const hasSaved = Boolean(saved?.present);

  if (hasSaved && !editing) {
    return (
      <Field label={rule.label} required={required} hint={hint} error={error}>
        {(a11y) => (
          <div className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3">
            <span {...a11y} id={a11y.id} className="font-mono text-[15px] tracking-wider text-gray-800">
              {saved.masked || "Saved"}
              <span className="sr-only"> (saved, hidden for your safety)</span>
            </span>
            {!disabled && (
              <button type="button" className={btnLink} onClick={() => onEditingChange(true)}>
                Change
              </button>
            )}
          </div>
        )}
      </Field>
    );
  }

  return (
    <Field
      label={rule.label}
      required={required}
      hint={hint || (hasSaved ? "Type the new number. The saved one stays until you save." : undefined)}
      error={error}
    >
      {(a11y) => (
        <div className="flex items-center gap-2">
          <input
            {...a11y}
            type="text"
            inputMode={rule.inputMode}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize={kind === "aadhaar" ? "off" : "characters"}
            spellCheck={false}
            disabled={disabled}
            value={value}
            placeholder={rule.placeholder}
            onChange={(e) => onChange(rule.clean(e.target.value))}
            className={`${inputCls(!!error)} font-mono tracking-wider`}
          />
          {hasSaved && (
            <button
              type="button"
              className={btnLink}
              onClick={() => {
                onChange("");
                onEditingChange(false);
              }}
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </Field>
  );
}
