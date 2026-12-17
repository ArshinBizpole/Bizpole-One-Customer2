// Customer dashboard entry (/dashboard/bizpoleone/company-registration[/:id]).
// List → one registration opens straight away; several show as cards.
// The server decides what is visible (own registrations, portal switched on, §15).
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { Building2, ChevronLeft, ChevronRight } from "lucide-react";
import {
  createPortalClient,
  getPortalFeatures,
  listMyRegistrations,
  messageForError,
} from "../../api/CompanyRegistrationApi";
import { Chip, Notice, Spinner, btnPrimary } from "../../components/companyRegistration/CregUi";
import { ENTITY_LABELS, formatDate, stageMeta } from "../../components/companyRegistration/cregLabels";
import RegistrationWorkspace from "./RegistrationWorkspace";

const BASE = "/dashboard/bizpoleone/company-registration";

export function RegistrationPortalList() {
  const [state, setState] = useState({ status: "loading", rows: [], error: null, dataEntry: false });

  const load = async () => {
    setState((s) => ({ ...s, status: "loading" }));
    const features = await getPortalFeatures();
    if (!features.enabled) {
      setState({ status: "off", rows: [], error: null, dataEntry: false });
      return;
    }
    try {
      const rows = await listMyRegistrations();
      setState({ status: "ready", rows, error: null, dataEntry: features.dataEntry });
    } catch (err) {
      setState({ status: err.code === "FEATURE_OFF" ? "off" : "error", rows: [], error: err, dataEntry: false });
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (state.status === "loading") return <Spinner label="Loading your company registrations…" />;
  if (state.status === "off") {
    return (
      <div className="mx-auto max-w-xl">
        <Notice tone="info" title="Not available yet">
          Online company registration details aren't switched on for your account yet. Your Bizpole contact will collect them
          with you.
        </Notice>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="mx-auto max-w-xl">
        <Notice
          tone="error"
          title="We couldn't load your registrations"
          action={
            <button type="button" className={btnPrimary} onClick={load}>
              Try again
            </button>
          }
        >
          {messageForError(state.error)}
        </Notice>
      </div>
    );
  }
  if (state.rows.length === 1) return <Navigate to={`${BASE}/${state.rows[0].registrationId}`} replace state={{ single: true }} />;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-[20px] font-bold text-[#1E2746]">Company registration</h1>
      <p className="mt-1 text-[14px] text-gray-600">
        {state.dataEntry
          ? "Fill in the details and upload the documents for your new company."
          : "Track your registration, then review and sign your confirmation form when it's ready."}
      </p>
      {state.rows.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
          <Building2 className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
          <p className="mt-3 text-[15px] font-semibold text-gray-900">No company registrations yet</p>
          <p className="mt-1 text-[14px] text-gray-600">
            When you order a company, LLP or OPC registration from us and our team starts work, it appears here.
          </p>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {state.rows.map((r) => {
            const stage = stageMeta(r.stage);
            return (
              <li key={r.registrationId}>
                <Link
                  to={`${BASE}/${r.registrationId}`}
                  className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:ring-[#F3C625] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2746]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-gray-900">{r.displayName || r.companyName || "New company"}</p>
                    <p className="mt-0.5 text-[13px] text-gray-600">
                      {r.scope === "NAME_ONLY" ? "Name reservation" : ENTITY_LABELS[r.entityType] || "Company"}
                      {r.orderCode ? ` · ${r.orderCode}` : ""}
                      {r.updatedAt ? ` · updated ${formatDate(r.updatedAt)}` : ""}
                    </p>
                  </div>
                  <Chip tone={state.dataEntry && r.editable && ["NAME", "KYC", "CCF"].includes(r.stage) ? "amber" : "gray"}>
                    {stage?.short || r.stage || "In progress"}
                  </Chip>
                  <ChevronRight className="h-5 w-5 text-gray-400" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function RegistrationPortalPage() {
  const { id } = useParams();
  const location = useLocation();
  const single = Boolean(location.state?.single);
  const validId = /^[1-9][0-9]{0,9}$/.test(String(id || ""));
  const client = useMemo(() => (validId ? createPortalClient(id) : null), [id, validId]);

  if (!client) return <Navigate to={BASE} replace />;
  return (
    <div className="flex flex-col gap-3">
      {!single && (
      <Link
        to={BASE}
        className="inline-flex min-h-[44px] w-fit items-center gap-1 rounded-lg px-1 text-[14px] font-medium text-gray-700 hover:text-[#1E2746] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625]"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> All registrations
      </Link>
      )}
      <RegistrationWorkspace client={client} />
    </div>
  );
}
