// Overview: where the registration is, and exactly what is still needed from this viewer.
// The to-do list is the server's `missing` object (§14.8): staff-only rules and documents waiting
// for review are already removed there, and a link holder only gets their own items.
// Data entry off (ctx.dataEntry false, the default): no to-do list at all. Staff collect the
// details through the service's Document Collection; this page shows where things stand and the
// "Review and sign" banner once a confirmation form is sent.
import { CheckCircle2, ChevronRight, Clock, FileSignature } from "lucide-react";
import { useRegistration } from "../../components/companyRegistration/RegistrationContext";
import { Card, Chip, btnPrimary } from "../../components/companyRegistration/CregUi";
import {
  ENTITY_LABELS,
  REVIEW_STATUS,
  SECTIONS,
  ccfNeedsMe,
  docLabel,
  formatDate,
  personName,
  sectionForIssue,
  stageMeta,
} from "../../components/companyRegistration/cregLabels";

const SECTION_LABEL = Object.fromEntries(SECTIONS.map((s) => [s.key, s.label]));

const DOC_REASON = {
  missing: "Not uploaded yet",
  rejected: "Please upload again",
  too_old: "Too old — please upload a recent one",
  pending_review: "Being checked",
};

export default function RegistrationHome() {
  const { ctx, goTo, ccfSummary } = useRegistration();
  const reg = ctx.registration;
  const isLink = ctx.mode === "link";
  const stage = stageMeta(ctx.stage);
  const collecting = ["NAME", "KYC", "CCF"].includes(ctx.stage);
  const dataEntry = ctx.dataEntry;

  const personById = Object.fromEntries(ctx.persons.map((p) => [String(p.personId), p]));
  const docByKey = Object.fromEntries(ctx.documents.map((d) => [`${d.docType}:${d.personId ?? ""}`, d]));

  // Group the server's errors by section (unknown paths go under "Other").
  const groups = {};
  ctx.missing.errors.forEach((e) => {
    const key = (isLink ? (sectionForIssue(e) === "documents" ? "documents" : "people") : sectionForIssue(e)) || "other";
    (groups[key] = groups[key] || []).push({ text: e.message, key: `${e.rule}-${e.path}-${e.personId ?? ""}` });
  });
  ctx.missing.missingDocs.forEach((m) => {
    const who = m.personId ? personById[String(m.personId)] : null;
    const doc = docByKey[`${m.docType}:${m.personId ?? ""}`];
    const label = m.label || docLabel(m.docType);
    const forWhom = who && !isLink ? ` for ${personName(who)}` : "";
    const remark = m.reason === "rejected" && doc?.reviewRemark ? ` (${doc.reviewRemark})` : "";
    (groups.documents = groups.documents || []).push({
      text: `${label}${forWhom}: ${DOC_REASON[m.reason] || DOC_REASON.missing}${remark}`,
      key: `doc-${m.docType}-${m.personId ?? ""}`,
      urgent: m.reason === "rejected" || m.reason === "too_old",
    });
  });
  const order = isLink ? ["people", "documents", "other"] : ["company", "office", "capital", "people", "documents", "other"];
  const groupKeys = order.filter((k) => groups[k]?.length);
  const totalTodo = groupKeys.reduce((n, k) => n + groups[k].length, 0);
  const pendingReview = ctx.documents.filter((d) => d.reviewStatus === "pending").length;

  return (
    <div className="flex flex-col gap-3">
      {ccfNeedsMe(ccfSummary) && (
        <Card className="ring-2 ring-[#F3C625]">
          <div className="flex items-start gap-3">
            <FileSignature className="mt-0.5 h-7 w-7 shrink-0 text-[#1E2746]" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h3 className="text-[16px] font-semibold text-[#1E2746]">Your confirmation form is ready</h3>
              <p className="mt-1 text-[14px] text-gray-700">
                Please check every detail, then sign it online. If anything is wrong, request a correction instead of signing.
              </p>
              <button type="button" className={`${btnPrimary} mt-3 w-full sm:w-auto`} onClick={() => goTo("ccf")}>
                Review and sign
              </button>
            </div>
          </div>
        </Card>
      )}
      {!dataEntry ? (
        <Card>
          <div className="flex items-start gap-3">
            {ctx.stage === "DONE" ? (
              <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-green-600" aria-hidden="true" />
            ) : (
              <Clock className="mt-0.5 h-7 w-7 shrink-0 text-[#E0AE00]" aria-hidden="true" />
            )}
            <div>
              <h3 className="text-[16px] font-semibold text-[#1E2746]">{stage?.label || "In progress"}</h3>
              <p className="mt-1 text-[14px] text-gray-700">
                {collecting
                  ? "Your Bizpole executive is preparing your company details. You'll get a link to review and sign your confirmation form."
                  : stage?.customerText || "Our team is working on your registration."}
              </p>
            </div>
          </div>
        </Card>
      ) : collecting && ctx.editable ? (
        totalTodo > 0 ? (
          <Card
            title={isLink ? "What we still need from you" : "What's left to fill"}
            subtitle={`${totalTodo} item${totalTodo === 1 ? "" : "s"}. Your details are saved as you go — you can come back any time${
              isLink ? " while this link is valid" : ""
            }.`}
          >
            <div className="flex flex-col gap-4">
              {groupKeys.map((k) => (
                <div key={k}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-gray-900">
                      {k === "other" ? "Other" : isLink && k === "people" ? "Your details" : isLink && k === "documents" ? "Your documents" : SECTION_LABEL[k]}
                    </h3>
                    {k !== "other" && (
                      <button
                        type="button"
                        onClick={() => goTo(k)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-[14px] font-semibold text-[#1E2746] hover:bg-[#FFF8DC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C625]"
                      >
                        {k === "documents" ? "Upload" : "Fill in"}
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {groups[k].map((item) => (
                      <li key={item.key} className="flex items-start gap-2 text-[14px] text-gray-700">
                        <span
                          aria-hidden="true"
                          className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${item.urgent ? "bg-red-500" : "bg-[#F3C625]"}`}
                        />
                        <span>{item.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-5 border-t border-gray-100 pt-4">
              <button type="button" className={`${btnPrimary} w-full sm:w-auto`} onClick={() => goTo(groupKeys[0] === "other" ? "people" : groupKeys[0])}>
                Continue where you left off
              </button>
            </div>
          </Card>
        ) : (
          <Card>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-green-600" aria-hidden="true" />
              <div>
                <h3 className="text-[16px] font-semibold text-[#1E2746]">You've done your part for now</h3>
                <p className="mt-1 text-[14px] text-gray-700">
                  {pendingReview > 0
                    ? `Our team is checking ${pendingReview} document${pendingReview === 1 ? "" : "s"}. `
                    : ""}
                  We'll let you know if anything else is needed. You can still review and update your details until your forms are
                  prepared.
                </p>
              </div>
            </div>
          </Card>
        )
      ) : (
        <Card>
          <div className="flex items-start gap-3">
            {ctx.stage === "DONE" ? (
              <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-green-600" aria-hidden="true" />
            ) : (
              <Clock className="mt-0.5 h-7 w-7 shrink-0 text-[#E0AE00]" aria-hidden="true" />
            )}
            <div>
              <h3 className="text-[16px] font-semibold text-[#1E2746]">{stage?.label || "In progress"}</h3>
              <p className="mt-1 text-[14px] text-gray-700">{stage?.customerText || "Our team is working on your registration."}</p>
            </div>
          </div>
        </Card>
      )}

      <Card title="About this registration" headingLevel={3}>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-[14px] sm:grid-cols-2">
          <Fact label="Type">{ctx.scope === "NAME_ONLY" ? "Company name reservation" : ENTITY_LABELS[ctx.entityType] || "—"}</Fact>
          {reg.orderCode && <Fact label="Order">{reg.orderCode}</Fact>}
          {reg.approvedName ? (
            <Fact label="Approved name">{reg.approvedName}</Fact>
          ) : (
            (reg.proposedName1 || reg.proposedName2) && (
              <Fact label="Proposed names">
                {[reg.proposedName1, reg.proposedName2].filter(Boolean).join(" · ")}
              </Fact>
            )
          )}
          {reg.executiveName && !isLink && <Fact label="Your Bizpole contact">{reg.executiveName}</Fact>}
          {reg.updatedAt && <Fact label="Last updated">{formatDate(reg.updatedAt)}</Fact>}
          {isLink && ctx.persons[0] && <Fact label="You are added as">{rolesText(ctx.persons[0])}</Fact>}
        </dl>
        {dataEntry && ctx.documents.length > 0 && (
          <div className="mt-4 border-t border-gray-100 pt-3">
            <p className="mb-2 text-[13px] font-medium text-gray-600">Documents</p>
            <div className="flex flex-wrap gap-2">
              {["verified", "pending", "rejected"].map((st) => {
                const n = ctx.documents.filter((d) => (st === "rejected" ? d.reviewStatus === "rejected" || d.reviewStatus === "needs_reupload" : d.reviewStatus === st)).length;
                return n ? (
                  <Chip key={st} tone={REVIEW_STATUS[st].tone}>
                    {n} {REVIEW_STATUS[st].label.toLowerCase()}
                  </Chip>
                ) : null;
              })}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-medium uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 break-words text-gray-900">{children}</dd>
    </div>
  );
}

function rolesText(p) {
  const r = p?.roles || {};
  const out = [];
  if (r.isDirector) out.push("Director");
  if (r.isDesignatedPartner) out.push("Designated partner");
  if (r.isSubscriber) out.push("Shareholder");
  if (r.isNominee) out.push("Nominee");
  if (r.isAuthorisedSignatory) out.push("Authorised signatory");
  return out.join(", ") || "Member";
}
