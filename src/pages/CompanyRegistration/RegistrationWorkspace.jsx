// One registration, for either the signed-in order customer (portal) or a director (link).
// Owns the loaded context, the shared dataVersion, the section switcher and the dirty-form guard.
// Sections render one at a time; each saves on its own (see useSectionSave).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Building2, FileSignature, FileText, Landmark, LayoutList, MapPin, Users } from "lucide-react";
import { messageForError } from "../../api/CompanyRegistrationApi";
import { RegistrationCtx, useRegistration } from "../../components/companyRegistration/RegistrationContext";
import StageProgress from "../../components/companyRegistration/StageProgress";
import { Notice, Spinner, btnPrimary } from "../../components/companyRegistration/CregUi";
import { ENTITY_LABELS, SECTIONS, ccfNeedsMe, isPostSignStage, sectionForIssue } from "../../components/companyRegistration/cregLabels";
import RegistrationHome from "./RegistrationHome";
import { CapitalSection, CompanySection, OfficeSection } from "./CompanyDetailsForm";
import PeopleForm from "./PeopleForm";
import DocumentsUpload from "./DocumentsUpload";
import CcfReview from "./CcfReview";
import RegistrationProgress from "./RegistrationProgress";

const ICONS = {
  overview: LayoutList,
  company: Building2,
  office: MapPin,
  capital: Landmark,
  people: Users,
  documents: FileText,
  ccf: FileSignature,
};

/** Stages from which a confirmation form can exist (review, sign, and the signed copy later). */
const CCF_STAGES = new Set(["CCF", "SIGN", "DSC", "MCA", "TRACKING", "DONE"]);

/** "Review & sign" is listed at CCF / SIGN, and later only when a form was actually sent. */
const showCcfSection = (ctx, ccf) => ctx.scope !== "NAME_ONLY" && (ctx.stage === "CCF" || ctx.stage === "SIGN" || Boolean(ccf));

/**
 * Sections this viewer can use. Link holders: their own details + documents only (+ the form to sign).
 * Data entry off (default): no detail / document sections at all, whoever is viewing; staff
 * collect those through the service's Document Collection and the customer only reviews and signs.
 * A ?s= for a hidden section falls back to the overview (see `active` below).
 */
function sectionsFor(ctx, ccf) {
  const ccfItem = showCcfSection(ctx, ccf) ? [{ key: "ccf", label: "Review & sign" }] : [];
  if (!ctx.dataEntry) return [{ key: "overview", label: "Overview" }, ...ccfItem];
  if (ctx.mode === "link") {
    return [
      { key: "overview", label: "Overview" },
      { key: "people", label: "Your details" },
      { key: "documents", label: "Your documents" },
      ...ccfItem,
    ];
  }
  if (ctx.scope === "NAME_ONLY") return SECTIONS.filter((s) => s.key === "overview" || s.key === "company");
  return [...SECTIONS, ...ccfItem];
}


/** Open to-do items per section, from the server's `missing` object (§14.8). */
function todoCounts(missing, dataEntry) {
  const counts = {};
  if (!dataEntry) return counts; // nothing for the customer to fill in

  (missing?.errors || []).forEach((e) => {
    const s = sectionForIssue(e);
    if (s) counts[s] = (counts[s] || 0) + 1;
  });
  const docs = (missing?.missingDocs || []).length;
  if (docs) counts.documents = (counts.documents || 0) + docs;
  return counts;
}

/**
 * @param client     createPortalClient(id) | createLinkClient()
 * @param onAuthLost (code) => void — link session ended / link revoked (link mode only)
 * @param headerRight extra header content (e.g. sign out for links)
 */
export default function RegistrationWorkspace({ client, onAuthLost, headerRight, initialContext = null }) {
  const [ctx, setCtx] = useState(initialContext);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const dirtyRef = useRef({});
  const [dirtyTick, setDirtyTick] = useState(0);
  const headingRef = useRef(null);
  // Summary of the confirmation form for the nav + overview (CcfReview loads its own full copy).
  const [ccfSummary, setCcfSummary] = useState(null);
  // Set when a save / upload was refused because customer data entry was switched off meanwhile.
  const [dataEntryOffNotice, setDataEntryOffNotice] = useState(false);

  /**
   * Every section passes its errors here first; true = handled, the section stops quietly.
   * - link session ended / link revoked → back to the link page;
   * - DATA_ENTRY_OFF (data entry switched off after this page loaded) → drop unsaved edits and
   *   switch the workspace to review-and-sign only; the detail sections disappear and the
   *   active one falls back to the overview.
   */
  const authLost = useCallback(
    (err) => {
      if (client.mode === "link" && (err?.code === "LINK_SESSION_REQUIRED" || err?.code === "LINK_INVALID")) {
        onAuthLost?.(err.code);
        return true;
      }
      if (err?.code === "DATA_ENTRY_OFF") {
        dirtyRef.current = {};
        setDirtyTick((t) => t + 1);
        setCtx((prev) => (prev ? { ...prev, dataEntry: false } : prev));
        setDataEntryOffNotice(true);
        return true;
      }
      return false;
    },
    [client.mode, onAuthLost],
  );

  // Every context fetch takes a ticket; only the newest answer is applied, so a slow refresh
  // started before a save can never put the old "missing" list back after a newer one.
  // A full reload also cancels any soft refresh still in flight; a soft refresh never cancels a
  // full reload (that one resets the forms and must land).
  const fetchSeq = useRef(0);
  const reloadSeq = useRef(0);

  /** Full load; resets every open form (used on first load and after a conflict). */
  const reload = useCallback(async () => {
    const seq = ++reloadSeq.current;
    fetchSeq.current++;
    try {
      const next = await client.getContext();
      if (seq !== reloadSeq.current) return;
      dirtyRef.current = {};
      setCtx(next);
      setLoadError(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (seq !== reloadSeq.current) return;
      if (authLost(err)) return;
      setLoadError(err);
    }
  }, [client, authLost]);

  /**
   * Background refresh of what's missing / documents / lock, without touching open forms.
   * Called after every successful save, upload or removal. One quiet retry on a network /
   * server / rate-limit failure so the "Still needed" lists and to-do counts don't stay stale.
   */
  const refreshSoft = useCallback(async () => {
    const seq = ++fetchSeq.current;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const next = await client.getContext();
        if (seq !== fetchSeq.current) return false;
        setCtx((prev) =>
          prev
            ? {
                ...prev,
                missing: next.missing,
                documents: next.documents,
                editable: next.editable,
                lockedReason: next.lockedReason,
                stage: next.stage,
                registration: { ...prev.registration, stage: next.registration.stage, stageStatus: next.registration.stageStatus },
                dataVersion: Math.max(prev.dataVersion, next.dataVersion),
              }
            : next,
        );
        return true;
      } catch (err) {
        if (authLost(err)) return false;
        const retryable = !err?.status || err.status >= 500 || err.code === "RATE_LIMITED";
        if (attempt > 0 || !retryable || seq !== fetchSeq.current) return false;
        await new Promise((r) => setTimeout(r, 1200));
        if (seq !== fetchSeq.current) return false;
      }
    }
    return false;
  }, [client, authLost]);

  useEffect(() => {
    if (!initialContext) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client]);

  // Quietly look for a sent form once the registration reaches the CCF stage. Any failure
  // (switched off, not sent yet) just means "no form": the section then says it isn't ready.
  const ccfStageKey = ctx && ctx.scope !== "NAME_ONLY" && CCF_STAGES.has(ctx.stage) ? `${ctx.stage}:${ctx.dataVersion}` : "";
  const refreshCcf = useCallback(async () => {
    if (typeof client.getCcf !== "function") return;
    try {
      setCcfSummary(await client.getCcf());
    } catch (err) {
      if (!authLost(err)) setCcfSummary(null);
    }
  }, [client, authLost]);
  useEffect(() => {
    if (ccfStageKey) refreshCcf();
    else setCcfSummary(null);
  }, [ccfStageKey, refreshCcf]);

  const applyVersion = useCallback((v) => {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) setCtx((prev) => (prev ? { ...prev, dataVersion: n } : prev));
  }, []);
  const setLocked = useCallback((locked) => {
    setCtx((prev) => (prev ? { ...prev, editable: !locked, lockedReason: locked ? "stage" : null } : prev));
  }, []);
  const patchCtx = useCallback((fn) => setCtx((prev) => (prev ? fn(prev) : prev)), []);
  const markDirty = useCallback((key, dirty) => {
    if (Boolean(dirtyRef.current[key]) === Boolean(dirty)) return;
    dirtyRef.current = { ...dirtyRef.current, [key]: Boolean(dirty) };
    setDirtyTick((t) => t + 1);
  }, []);

  const anyDirty = useMemo(
    () => Object.values(dirtyRef.current).some(Boolean),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dirtyTick],
  );

  // Warn before closing the tab / reloading with unsaved changes.
  useEffect(() => {
    if (!anyDirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [anyDirty]);

  const sections = ctx ? sectionsFor(ctx, ccfSummary) : [];
  // A director link with data entry off opens straight on the form to review / sign (when there
  // is one); otherwise the overview, which says the form is being prepared.
  const defaultKey = ctx && !ctx.dataEntry && ctx.mode === "link" && sections.some((s) => s.key === "ccf") ? "ccf" : "overview";
  const requested = params.get("s") || defaultKey;
  // Data entry off = sign-only: the customer / director only checks and signs the CCF. No stage
  // tracker, no menu: the form when one is out, otherwise a short "being prepared" note.
  const signOnly = Boolean(ctx) && !ctx.dataEntry;
  // After signing (DSC, MCA, TRACKING, DONE) the customer sees a read-only progress card, with the signed form below it.
  const postSign = signOnly && ctx.scope !== "NAME_ONLY" && isPostSignStage(ctx.stage);
  const active = signOnly
    ? postSign ? "progress" : sections.some((s) => s.key === "ccf") ? "ccf" : "waiting"
    : sections.some((s) => s.key === requested) ? requested : "overview";

  const goTo = useCallback(
    (key) => {
      if (key === active) return;
      if (Object.values(dirtyRef.current).some(Boolean)) {
        const leave = window.confirm("You have unsaved changes. Leave this section without saving?");
        if (!leave) return;
        dirtyRef.current = {};
        setDirtyTick((t) => t + 1);
      }
      const next = new URLSearchParams(params);
      if (key === defaultKey) next.delete("s");
      else next.set("s", key);
      setParams(next, { replace: false, state: location.state });
      // Move focus to the section heading for keyboard / screen-reader users.
      setTimeout(() => headingRef.current?.focus(), 0);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [active, defaultKey, params, setParams, location.state],
  );

  const value = useMemo(
    () =>
      ctx && {
        client,
        ctx,
        reload,
        refreshSoft,
        applyVersion,
        setLocked,
        patchCtx,
        markDirty,
        goTo,
        authLost,
        readOnly: !ctx.editable,
        ccfSummary,
        refreshCcf,
        noteCcf: setCcfSummary,
      },
    [client, ctx, reload, refreshSoft, applyVersion, setLocked, patchCtx, markDirty, goTo, authLost, ccfSummary, refreshCcf],
  );

  if (loadError && !ctx) {
    return (
      <div className="mx-auto max-w-xl p-4">
        <Notice
          tone={loadError.code === "NOT_FOUND" || loadError.code === "FEATURE_OFF" ? "info" : "error"}
          title={loadError.code === "NOT_FOUND" ? "Registration not found" : "We couldn't open your registration"}
          action={
            loadError.code !== "NOT_FOUND" && loadError.code !== "FEATURE_OFF" ? (
              <button type="button" className={btnPrimary} onClick={reload}>
                Try again
              </button>
            ) : null
          }
        >
          {messageForError(loadError)}
        </Notice>
      </div>
    );
  }
  if (!ctx) return <Spinner label="Opening your registration…" />;

  const counts = todoCounts(ctx.missing, ctx.dataEntry);
  if (ccfNeedsMe(ccfSummary)) counts.ccf = 1;
  const reg = ctx.registration;
  const title = reg.displayName || reg.approvedName || reg.proposedName1 || reg.companyName || "Your company";
  const activeMeta = sections.find((s) => s.key === active);

  return (
    <RegistrationCtx.Provider value={value}>
      <div className={`mx-auto w-full ${signOnly ? "max-w-3xl" : "max-w-5xl"}`}>
        {/* Header */}
        <header className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-gray-500">
                {ctx.scope === "NAME_ONLY" ? "Company name reservation" : ENTITY_LABELS[ctx.entityType] || "Company registration"}
                {reg.orderCode ? ` · ${reg.orderCode}` : ""}
              </p>
              <h1 className="mt-0.5 break-words text-[20px] font-bold leading-tight text-[#1E2746] sm:text-[22px]">{title}</h1>
            </div>
            {headerRight}
          </div>
          {!signOnly && (
          <div className="mt-4">
            <StageProgress
              stage={ctx.stage}
              scope={ctx.scope}
              onReviewSign={sections.some((s) => s.key === "ccf") ? () => goTo("ccf") : null}
              awaitingSignature={ccfNeedsMe(ccfSummary)}
            />
          </div>
          )}
        </header>

        {dataEntryOffNotice && !ctx.dataEntry && (
          <Notice tone="info" className="mt-3" title="Your details are being prepared for you">
            {messageForError({ code: "DATA_ENTRY_OFF" })}
          </Notice>
        )}

        {/* Data entry off: nothing here is editable by design, so no "locked" notice (the overview explains). */}
        {ctx.dataEntry &&
          !ctx.editable &&
          (ctx.stage === "SIGN" && sections.some((s) => s.key === "ccf") ? (
            <Notice
              tone="info"
              className="mt-3"
              title="Your confirmation form has been sent"
              action={
                active !== "ccf" ? (
                  <button type="button" className={btnPrimary} onClick={() => goTo("ccf")}>
                    Review and sign
                  </button>
                ) : null
              }
            >
              Details can't be edited while the form is out for signature. If something is wrong, use “Request a correction” on
              the form; that re-opens your details.
            </Notice>
          ) : (
            <Notice tone="info" className="mt-3" title="Your details are locked">
              Your forms are being prepared, so these details can't be changed here any more. If something is wrong, please
              tell your Bizpole contact{reg.executiveName ? ` (${reg.executiveName})` : ""}.
            </Notice>
          ))}

        {signOnly ? (
          <section className="mt-3 w-full" aria-labelledby="creg-section-heading">
            <h2 id="creg-section-heading" ref={headingRef} tabIndex={-1} className="sr-only">
              {active === "ccf" ? "Review & sign" : active === "progress" ? "Registration progress" : "Confirmation form"}
            </h2>
            <SectionBody key={`${active}-${reloadKey}`} active={active} hasCcf={sections.some((s) => s.key === "ccf")} />
          </section>
        ) : (
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start">
          {/* Section switcher: scrollable chips on phones, a list on large screens */}
          <nav aria-label="Registration sections" className="lg:sticky lg:top-3 lg:w-60 lg:shrink-0">
            <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-2xl lg:bg-white lg:p-2 lg:shadow-sm lg:ring-1 lg:ring-black/5 [&::-webkit-scrollbar]:hidden">
              {sections.map((s) => {
                const Icon = ICONS[s.key] || LayoutList;
                const n = counts[s.key] || 0;
                const isActive = s.key === active;
                return (
                  <li key={s.key} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => goTo(s.key)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-[44px] w-full items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[14px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2746] lg:rounded-xl ${
                        isActive ? "bg-[#F3C625] text-[#1E2746] shadow-inner" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 lg:ring-0"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="lg:flex-1 lg:text-left">{s.label}</span>
                      {s.key !== "overview" && n > 0 && (
                        <span
                          className={`ml-1 rounded-full px-1.5 text-[11px] font-bold ${isActive ? "bg-[#1E2746] text-white" : "bg-red-100 text-red-800"}`}
                        >
                          {n}
                          <span className="sr-only">{s.key === "ccf" ? " signature needed" : ` item${n === 1 ? "" : "s"} to do`}</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <section className="min-w-0 flex-1" aria-labelledby="creg-section-heading">
            <h2 id="creg-section-heading" ref={headingRef} tabIndex={-1} className="sr-only">
              {activeMeta?.label}
            </h2>
            <SectionBody key={`${active}-${reloadKey}`} active={active} />
          </section>
        </div>
        )}
      </div>
    </RegistrationCtx.Provider>
  );
}

function SectionBody({ active, hasCcf = false }) {
  switch (active) {
    case "progress":
      return (
        <div className="flex flex-col gap-3">
          <RegistrationProgress />
          {hasCcf && <CcfReview postSign />}
        </div>
      );
    case "company":
      return <CompanySection />;
    case "office":
      return <OfficeSection />;
    case "capital":
      return <CapitalSection />;
    case "people":
      return <PeopleForm />;
    case "documents":
      return <DocumentsUpload />;
    case "ccf":
      return <CcfReview />;
    case "waiting":
      return <SignOnlyWaiting />;
    default:
      return <RegistrationHome />;
  }
}

/** Sign-only mode before a form is sent: nothing for the customer to do yet. */
function SignOnlyWaiting() {
  const { ctx } = useRegistration();
  const reg = ctx.registration;
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
      <h3 className="text-[18px] font-semibold text-[#1E2746]">Your confirmation form is being prepared</h3>
      <p className="mx-auto mt-2 max-w-md text-[14px] text-gray-700">
        Your Bizpole executive{reg.executiveName ? ` (${reg.executiveName})` : ""} is preparing your company details. You'll
        get a link to review and sign the form here. There is nothing you need to do until then.
      </p>
    </div>
  );
}
