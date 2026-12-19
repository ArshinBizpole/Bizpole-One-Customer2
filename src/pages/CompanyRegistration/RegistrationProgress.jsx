// Read-only progress after the confirmation form is signed (stages DSC, MCA, TRACKING, DONE).
// Shown in sign-only mode (customer data entry off) for the portal customer and the director link.
// Plain wording only: no internal stage codes. Only fields the customer / link APIs return are
// used; a field that is missing (executive name, CIN, incorporation date, certificates) is
// simply left out. Document links are opened through the API client, never built here.
import { useState } from "react";
import { Check, FileText, PartyPopper } from "lucide-react";
import { messageForError, openDocument } from "../../api/CompanyRegistrationApi";
import { useRegistration } from "../../components/companyRegistration/RegistrationContext";
import { Card, Notice, btnSecondary } from "../../components/companyRegistration/CregUi";
import { docLabel, formatDate } from "../../components/companyRegistration/cregLabels";

const STEPS = ["Signed", "Digital signatures", "Filing with MCA", "Under MCA review", "Incorporated"];
// Registration stage → index of the current step. DONE = every step complete.
const STEP_OF_STAGE = { DSC: 1, MCA: 2, TRACKING: 3, DONE: 5 };

/** Document types the server may return once the company is incorporated (contract §25.0 / §25.8). */
const CERT_TYPES = ["coi", "moa", "aoa", "llp_deed", "share_certificate", "bank_resolution", "pan_letter", "tan_letter"];
const CERT_LABELS = {
  coi: "Certificate of Incorporation",
  moa: "Memorandum of Association (MoA)",
  aoa: "Articles of Association (AoA)",
  llp_deed: "LLP agreement",
  share_certificate: "Share certificate",
  bank_resolution: "Bank resolution",
  pan_letter: "Company PAN letter",
  tan_letter: "Company TAN letter",
};

function nowText(stage, who) {
  switch (stage) {
    case "DSC":
      return `Thank you, your form is signed. ${who} is arranging the digital signatures for the directors. You may be asked for a quick step to complete them.`;
    case "MCA":
      return `${who} is preparing and filing your application with the Ministry of Corporate Affairs (MCA).`;
    case "TRACKING":
      return `Your application has been filed and is with the Ministry of Corporate Affairs for review. ${who} is following it up. There is nothing you need to do.`;
    default:
      return "";
  }
}

export default function RegistrationProgress() {
  const { client, ctx, authLost } = useRegistration();
  const reg = ctx.registration;
  const stage = ctx.stage;
  const current = STEP_OF_STAGE[stage] ?? 1;
  const done = stage === "DONE";
  const who = reg.executiveName ? `Your Bizpole executive (${reg.executiveName})` : "Your Bizpole executive";

  const [opening, setOpening] = useState(null);
  const [docError, setDocError] = useState(null);

  const certs = done
    ? ctx.documents.filter((d) => CERT_TYPES.includes(d.docType) && d.isCurrent !== false && d.file?.fileName)
    : [];
  const cin = done && reg.cin ? String(reg.cin) : "";
  const incorporatedOn = done && reg.incorporationDate ? formatDate(reg.incorporationDate) : "";

  const open = async (doc) => {
    setOpening(doc.documentId);
    setDocError(null);
    try {
      await openDocument(client, doc.documentId);
    } catch (err) {
      if (!authLost(err)) setDocError(err);
    } finally {
      setOpening(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Card title={done ? "Your company is incorporated" : "Your company registration"} headingLevel={3}>
        {done ? (
          <div className="flex items-start gap-3 rounded-xl bg-green-50 p-3 text-green-900 ring-1 ring-green-200">
            <PartyPopper className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div className="min-w-0 text-[14px]">
              <p className="font-semibold">Congratulations, your company is now registered.</p>
              {(cin || incorporatedOn) && (
                <dl className="mt-1.5 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {cin && (
                    <div>
                      <dt className="text-[12px] text-green-800">Company identification number</dt>
                      <dd className="break-all font-mono font-semibold">{cin}</dd>
                    </div>
                  )}
                  {incorporatedOn && (
                    <div>
                      <dt className="text-[12px] text-green-800">Incorporated on</dt>
                      <dd className="font-semibold">{incorporatedOn}</dd>
                    </div>
                  )}
                </dl>
              )}
            </div>
          </div>
        ) : (
          <p className="text-[14px] text-gray-700">{nowText(stage, who)}</p>
        )}

        <ol className="mt-4 flex flex-col gap-0" aria-label="Registration progress">
          {STEPS.map((label, i) => {
            const isDone = i < current;
            const isCurrent = i === current;
            return (
              <li key={label} className="relative flex items-center gap-3 pb-3 last:pb-0" aria-current={isCurrent ? "step" : undefined}>
                {i < STEPS.length - 1 && (
                  <span aria-hidden="true" className={`absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-0.5 ${isDone ? "bg-[#F3C625]" : "bg-gray-200"}`} />
                )}
                <span
                  aria-hidden="true"
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                    isDone ? "bg-[#F3C625] text-[#1E2746]" : isCurrent ? "bg-[#1E2746] text-white ring-4 ring-[#F3C625]/50" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span className={`text-[14px] ${isCurrent ? "font-semibold text-[#1E2746]" : isDone ? "text-gray-800" : "text-gray-500"}`}>
                  {label}
                  <span className="sr-only">{isDone ? " (done)" : isCurrent ? " (happening now)" : " (not started)"}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </Card>

      {done && certs.length > 0 && (
        <Card title="Your company documents" headingLevel={3}>
          {docError && (
            <Notice tone="error" className="mb-3">
              {messageForError(docError)}
            </Notice>
          )}
          <ul className="divide-y divide-gray-100">
            {certs.map((d) => (
              <li key={d.documentId} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="flex min-w-0 items-center gap-2 text-[14px] text-gray-800">
                  <FileText className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                  <span className="min-w-0 break-words">{CERT_LABELS[d.docType] || docLabel(d.docType)}</span>
                </span>
                <button
                  type="button"
                  className={btnSecondary}
                  disabled={opening === d.documentId}
                  onClick={() => open(d)}
                  aria-label={`View ${CERT_LABELS[d.docType] || docLabel(d.docType)}`}
                >
                  {opening === d.documentId ? "Opening…" : "View"}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
