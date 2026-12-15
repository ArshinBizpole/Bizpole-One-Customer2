// Local form state + "has it changed" + the changed keys only.
// Saves send only what changed, so an untouched critical field keeps its confirmed source
// (contract §14.5: a customer edit of a critical field turns it back into "suggested").
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRegistration } from "./RegistrationContext";

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function useDirtyForm(sectionKey, initial) {
  const { markDirty } = useRegistration();
  const [base, setBase] = useState(initial);
  const [form, setForm] = useState(initial);

  const changed = useMemo(() => Object.keys(form).filter((k) => !same(form[k], base[k])), [form, base]);
  const dirty = changed.length > 0;

  useEffect(() => {
    markDirty(sectionKey, dirty);
  }, [dirty, markDirty, sectionKey]);
  useEffect(() => () => markDirty(sectionKey, false), [markDirty, sectionKey]);

  const set = useCallback((key) => (value) => setForm((f) => ({ ...f, [key]: value })), []);
  /** After a successful save: the saved values become the new baseline. */
  const commit = useCallback((next) => {
    setBase(next);
    setForm(next);
  }, []);

  return { form, setForm, set, base, changed, dirty, commit };
}

/** "" → null, trims strings. */
export const clean = (v) => {
  if (typeof v === "string") {
    const t = v.trim();
    return t === "" ? null : t;
  }
  return v === undefined ? null : v;
};

/** Number input value → number | null. */
export const numOrNull = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};
