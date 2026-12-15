// Address block shared by the office and person forms (contract §9.1 / §9.5 address keys).
import { STATES } from "./cregLabels";
import { SelectField, TextField } from "./CregUi";

export const EMPTY_ADDRESS = { line1: "", line2: "", city: "", district: "", stateCode: "", pinCode: "" };

export const addressFrom = (a) => ({
  line1: a?.line1 ?? "",
  line2: a?.line2 ?? "",
  city: a?.city ?? "",
  district: a?.district ?? "",
  stateCode: a?.stateCode ?? "",
  pinCode: a?.pinCode ?? "",
});

/** Client checks mirroring the server limits; returns { key: message }. */
export function addressErrors(a, { required = true } = {}) {
  const e = {};
  if (required && !a.line1.trim()) e.line1 = "Enter the building / house number and street.";
  if (required && !a.city.trim()) e.city = "Enter the city or town.";
  if (required && !a.stateCode) e.stateCode = "Choose the state.";
  if ((required || a.pinCode) && !/^[1-9][0-9]{5}$/.test(a.pinCode)) e.pinCode = "PIN code has 6 digits.";
  return e;
}

/** Trimmed copy, with empty optional fields as null (null clears on the server). */
export const addressPayload = (a) => ({
  line1: a.line1.trim(),
  line2: a.line2.trim() || null,
  city: a.city.trim(),
  district: a.district.trim() || null,
  stateCode: a.stateCode || null,
  pinCode: a.pinCode.trim(),
});

export default function AddressFields({ value, onChange, errors = {}, disabled, idPrefix = "addr", required = true }) {
  const set = (k) => (v) => onChange({ ...value, [k]: v });
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-prefix={idPrefix}>
      <div className="sm:col-span-2">
        <TextField
          label="Building / house no. and street"
          required={required}
          value={value.line1}
          onChange={set("line1")}
          error={errors.line1}
          disabled={disabled}
          maxLength={200}
          autoComplete="address-line1"
        />
      </div>
      <div className="sm:col-span-2">
        <TextField
          label="Area / landmark"
          value={value.line2}
          onChange={set("line2")}
          error={errors.line2}
          disabled={disabled}
          maxLength={200}
          autoComplete="address-line2"
        />
      </div>
      <TextField
        label="City / town"
        required={required}
        value={value.city}
        onChange={set("city")}
        error={errors.city}
        disabled={disabled}
        maxLength={100}
        autoComplete="address-level2"
      />
      <TextField label="District" value={value.district} onChange={set("district")} error={errors.district} disabled={disabled} maxLength={100} />
      <SelectField
        label="State"
        required={required}
        value={value.stateCode}
        onChange={set("stateCode")}
        options={STATES}
        error={errors.stateCode}
        disabled={disabled}
        placeholder="Choose state"
      />
      <TextField
        label="PIN code"
        required={required}
        value={value.pinCode}
        onChange={(v) => set("pinCode")(v.replace(/\D/g, "").slice(0, 6))}
        error={errors.pinCode}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="postal-code"
      />
    </div>
  );
}
