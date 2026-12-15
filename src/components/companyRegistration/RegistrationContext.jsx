// Shared state for one registration workspace (portal or link) + the per-section save hook.
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { messageForError, normaliseMissing } from "../../api/CompanyRegistrationApi";
import { Notice, btnPrimary, btnSecondary } from "./CregUi";

export const RegistrationCtx = createContext(null);

/** { client, ctx, reload, refreshSoft, applyVersion, setLocked, patchCtx, markDirty, goTo, authLost, readOnly } */
export const useRegistration = () => {
  const v = useContext(RegistrationCtx);
  if (!v) throw new Error("useRegistration must be used inside a registration workspace");
  return v;
};

/** VALIDATION `data.errors = [{field, message}]` → { field: message } (nested keys keep their dots). */
const fieldErrorsFrom = (err) => {
  const list = Array.isArray(err?.data?.errors) ? err.data.errors : [];
  const out = {};
  list.forEach((e) => {
    if (e && e.field) out[e.field] = e.message || "Please check this value.";
  });
  return out;
};

/**
 * Save one section with optimistic concurrency.
 * - sends `expectedDataVersion` = the version this screen loaded;
 * - success → adopts the returned `dataVersion` (one counter covers every section, so the next
 *   section's save must use it), calls onSaved(data), then refreshes `missing` (the "Still
 *   needed" boxes and the to-do counts): from the response when it carries one, and always
 *   from a re-fetch of the detail (the save responses in §15/§16.3 don't carry it today);
 * - VERSION_CONFLICT → `conflict` (show <ConflictNotice/>);
 * - LOCKED → workspace turns read-only;
 * - VALIDATION → `fieldErrors` per field.
 * Double taps are ignored while a save is in flight.
 */
export function useSectionSave(sectionKey, request, onSaved) {
  const { ctx, applyVersion, setLocked, markDirty, authLost, patchCtx, refreshSoft } = useRegistration();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [conflict, setConflict] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const inFlight = useRef(false);

  const save = useCallback(
    async (body) => {
      if (inFlight.current) return false;
      inFlight.current = true;
      setSaving(true);
      setError("");
      setFieldErrors({});
      try {
        const data = await request({ ...body, expectedDataVersion: ctx.dataVersion });
        applyVersion(data?.dataVersion);
        markDirty(sectionKey, false);
        setSavedAt(new Date());
        if (data && typeof data === "object" && data.missing && typeof data.missing === "object") {
          const missing = normaliseMissing(data.missing);
          patchCtx((prev) => ({ ...prev, missing }));
        }
        onSaved?.(data);
        refreshSoft();
        return true;
      } catch (err) {
        if (authLost(err)) return false;
        if (err.code === "VERSION_CONFLICT") {
          setConflict(true);
        } else if (err.code === "LOCKED") {
          setLocked(true);
          setError(messageForError(err));
        } else if (err.code === "VALIDATION" || err.code === "UNKNOWN_FIELD") {
          const fe = fieldErrorsFrom(err);
          setFieldErrors(fe);
          setError(
            Object.keys(fe).length ? "Please correct the highlighted fields." : messageForError(err),
          );
        } else {
          setError(messageForError(err));
        }
        return false;
      } finally {
        inFlight.current = false;
        setSaving(false);
      }
    },
    [request, ctx.dataVersion, applyVersion, setLocked, markDirty, authLost, sectionKey, onSaved, patchCtx, refreshSoft],
  );

  return { save, saving, error, setError, fieldErrors, setFieldErrors, conflict, setConflict, savedAt };
}

/** Shown when the server answers VERSION_CONFLICT for a section. */
export function ConflictNotice({ onReload, onDismiss }) {
  const [reloading, setReloading] = useState(false);
  return (
    <Notice
      tone="warning"
      title="These details were changed while you were editing"
      action={
        <>
          <button
            type="button"
            className={btnPrimary}
            disabled={reloading}
            onClick={async () => {
              setReloading(true);
              try {
                await onReload();
              } finally {
                setReloading(false);
              }
            }}
          >
            {reloading ? "Loading…" : "Load the latest details"}
          </button>
          <button type="button" className={btnSecondary} onClick={onDismiss}>
            Keep my changes for now
          </button>
        </>
      }
    >
      Someone (maybe your Bizpole contact or another director) saved changes after you opened this page. Load the latest
      details and enter your changes again. Unsaved changes in this section will be replaced.
    </Notice>
  );
}

/** Footer for a section form: error, saved time, Save button. */
export function SaveBar({ saving, error, savedAt, dirty, disabled, label = "Save" }) {
  return (
    <div className="mt-5 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-h-[20px] text-[13px]" aria-live="polite">
        {error ? (
          <span className="font-medium text-red-700">{error}</span>
        ) : dirty ? (
          <span className="text-amber-800">You have unsaved changes.</span>
        ) : savedAt ? (
          <span className="text-green-800">
            Saved at {savedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
          </span>
        ) : null}
      </div>
      <button type="submit" className={`${btnPrimary} w-full sm:w-auto`} disabled={saving || disabled}>
        {saving ? "Saving…" : label}
      </button>
    </div>
  );
}
