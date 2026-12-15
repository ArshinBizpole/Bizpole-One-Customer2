// KYC and office documents. One row per requirement (server `missing.missingDocs`) or uploaded
// document (current version), grouped per person and "Company / office".
// Rejected items show the reviewer's remark and an "Upload again" button.
// Client checks (type by file bytes, ≤ 10 MB after shrinking photos) run before the upload;
// the server re-checks everything.
import { useMemo, useRef, useState } from "react";
import { Eye, FileText, Upload } from "lucide-react";
import { messageForError, openDocument } from "../../api/CompanyRegistrationApi";
import { useRegistration } from "../../components/companyRegistration/RegistrationContext";
import { Card, Chip, Notice, SelectField, TextField, btnPrimary, btnSecondary } from "../../components/companyRegistration/CregUi";
import { ACCEPT_ATTR, formatBytes, prepareUpload } from "../../components/companyRegistration/fileChecks";
import {
  COMPANY_DOC_TYPES,
  DATED_DOC_TYPES,
  DOC_LABELS,
  PERSON_DOC_TYPES,
  REVIEW_STATUS,
  docLabel,
  formatDate,
  personName,
} from "../../components/companyRegistration/cregLabels";

const rowKey = (docType, personId) => `${docType}:${personId ?? ""}`;
const RANK = { rejected: 0, needs_reupload: 0, too_old: 0, missing: 1, pending: 2, verified: 3 };

export default function DocumentsUpload() {
  const { ctx, readOnly } = useRegistration();
  const isLink = ctx.mode === "link";

  const groups = useMemo(() => {
    const rows = new Map();
    ctx.documents
      .filter((d) => d.isCurrent !== false)
      .forEach((d) => rows.set(rowKey(d.docType, d.personId), { docType: d.docType, personId: d.personId ?? null, document: d, reason: null, label: null }));
    ctx.missing.missingDocs.forEach((m) => {
      const k = rowKey(m.docType, m.personId);
      const existing = rows.get(k);
      rows.set(k, { docType: m.docType, personId: m.personId ?? null, document: existing?.document || null, reason: m.reason, label: m.label || null });
    });
    const status = (r) => (r.reason === "too_old" ? "too_old" : r.document ? r.document.reviewStatus || "pending" : "missing");
    const byGroup = new Map();
    const order = isLink ? ctx.persons.map((p) => String(p.personId)) : ["company", ...ctx.persons.map((p) => String(p.personId))];
    order.forEach((g) => byGroup.set(g, []));
    rows.forEach((r) => {
      const g = r.personId == null ? "company" : String(r.personId);
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push({ ...r, status: status(r) });
    });
    byGroup.forEach((list) => list.sort((a, b) => (RANK[a.status] ?? 9) - (RANK[b.status] ?? 9)));
    return byGroup;
  }, [ctx.documents, ctx.missing.missingDocs, ctx.persons, isLink]);

  const personById = Object.fromEntries(ctx.persons.map((p) => [String(p.personId), p]));
  const totalRows = [...groups.values()].reduce((n, l) => n + l.length, 0);

  return (
    <div className="flex flex-col gap-3">
      <Card
        title={isLink ? "Your documents" : "Documents"}
        subtitle="Clear photos or scans in PDF, JPG or PNG, up to 10 MB each. Make sure all four corners are visible and nothing is blurred."
      >
        {totalRows === 0 ? (
          <p className="text-[14px] text-gray-700">
            {ctx.persons.length === 0 && !isLink
              ? "Add the people first (in People). We'll then show the documents each person needs."
              : "Nothing to upload right now. Our team will tell you if anything is needed."}
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {[...groups.entries()]
              .filter(([, list]) => list.length > 0)
              .map(([g, list]) => (
                <section key={g} aria-labelledby={`creg-docs-${g}`}>
                  <h3 id={`creg-docs-${g}`} className="mb-2 text-[15px] font-semibold text-gray-900">
                    {g === "company" ? "Company / office" : isLink ? "Your documents" : personName(personById[g])}
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {list.map((r) => (
                      <DocRow key={rowKey(r.docType, r.personId)} row={r} readOnly={readOnly} />
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        )}
      </Card>

      {!readOnly && (ctx.persons.length > 0 || !isLink) && <ExtraUpload />}
    </div>
  );
}

/** One requirement / document. */
function DocRow({ row, readOnly }) {
  const { client } = useRegistration();
  const doc = row.document;
  const meta = row.status === "too_old" ? { label: "Too old", tone: "red" } : REVIEW_STATUS[row.status] || REVIEW_STATUS.missing;
  const needsAction = ["missing", "rejected", "needs_reupload", "too_old"].includes(row.status);
  const label = row.label || docLabel(row.docType);
  const [viewError, setViewError] = useState("");
  const [viewing, setViewing] = useState(false);

  const view = async () => {
    if (!doc || viewing) return;
    setViewError("");
    setViewing(true);
    try {
      await openDocument(client, doc.documentId);
    } catch (err) {
      setViewError(messageForError(err));
    } finally {
      setViewing(false);
    }
  };

  return (
    <li className={`rounded-xl p-3 ring-1 ${needsAction && row.status !== "missing" ? "bg-red-50/40 ring-red-200" : "ring-gray-200"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-gray-900">{label}</p>
          {DOC_LABELS[row.docType]?.hint && <p className="text-[12px] text-gray-600">{DOC_LABELS[row.docType].hint}</p>}
        </div>
        <Chip tone={meta.tone}>{meta.label}</Chip>
      </div>

      {(row.status === "rejected" || row.status === "needs_reupload") && doc?.reviewRemark && (
        <p className="mt-2 rounded-lg bg-white p-2 text-[13px] text-red-900 ring-1 ring-red-200">
          <span className="font-semibold">Why: </span>
          {doc.reviewRemark}
        </p>
      )}
      {row.status === "too_old" && (
        <p className="mt-2 text-[13px] text-red-900">This document is too old. Please upload a recent one.</p>
      )}

      {doc?.file && (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-gray-600">
          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{doc.file.fileName || "Uploaded file"}</span>
          {doc.file.sizeBytes ? <span>· {formatBytes(doc.file.sizeBytes)}</span> : null}
          {doc.uploadedAt ? <span>· {formatDate(doc.uploadedAt)}</span> : null}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {doc && (
          <button type="button" className={btnSecondary} onClick={view} disabled={viewing} aria-label={`View ${label}`}>
            <Eye className="h-4 w-4" aria-hidden="true" /> {viewing ? "Opening…" : "View"}
          </button>
        )}
        {!readOnly && (
          <Uploader
            docType={row.docType}
            personId={row.personId}
            label={label}
            primary={needsAction}
            buttonText={row.status === "missing" ? "Upload" : needsAction ? "Upload again" : "Replace"}
          />
        )}
      </div>
      {viewError && (
        <p role="alert" className="mt-2 text-[13px] font-medium text-red-700">
          {viewError}
        </p>
      )}
    </li>
  );
}

/**
 * File picker + checks + (for bills) the date on the document + upload with progress.
 */
function Uploader({ docType, personId, label, primary, buttonText }) {
  const { client, patchCtx, refreshSoft, setLocked, authLost } = useRegistration();
  const inputRef = useRef(null);
  const [pending, setPending] = useState(null); // prepared File waiting for a date
  const [docDate, setDocDate] = useState("");
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const busy = progress !== null;
  const dated = DATED_DOC_TYPES.has(docType);

  const upload = async (file, date) => {
    setError("");
    setDone(false);
    setProgress(0);
    try {
      const data = await client.uploadDocument({ file, docType, personId, docDate: date || undefined }, setProgress);
      const saved = data?.document;
      if (saved) {
        patchCtx((prev) => ({
          ...prev,
          documents: [
            ...prev.documents.filter((d) => rowKey(d.docType, d.personId) !== rowKey(saved.docType, saved.personId)),
            saved,
          ],
          missing: {
            ...prev.missing,
            missingDocs: prev.missing.missingDocs.filter((m) => rowKey(m.docType, m.personId) !== rowKey(saved.docType, saved.personId)),
          },
        }));
      }
      setPending(null);
      setDocDate("");
      setDone(true);
      refreshSoft();
    } catch (err) {
      if (authLost(err)) return;
      if (err.code === "LOCKED") setLocked(true);
      setError(messageForError(err));
    } finally {
      setProgress(null);
    }
  };

  const onPick = async (e) => {
    const picked = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again after an error
    if (!picked) return;
    setError("");
    setDone(false);
    const res = await prepareUpload(picked);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (dated) {
      setPending(res.file);
      return;
    }
    upload(res.file);
  };

  const inputId = `creg-file-${docType}-${personId ?? "c"}`;
  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto">
      <input ref={inputRef} id={inputId} type="file" accept={ACCEPT_ATTR} className="sr-only" tabIndex={-1} onChange={onPick} aria-hidden="true" />
      {!pending && (
        <button
          type="button"
          className={primary ? btnPrimary : btnSecondary}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          aria-label={`${buttonText}: ${label}`}
        >
          <Upload className="h-4 w-4" aria-hidden="true" /> {busy ? "Uploading…" : buttonText}
        </button>
      )}

      {pending && (
        <div className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 ring-1 ring-gray-200 sm:min-w-[320px]">
          <p className="truncate text-[13px] text-gray-700">
            {pending.name} · {formatBytes(pending.size)}
          </p>
          <TextField
            label="Date on the document"
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            value={docDate}
            onChange={setDocDate}
            hint="The bill or statement date. It must be within the last 2 months."
          />
          <div className="flex gap-2">
            <button type="button" className={btnPrimary} disabled={busy || !docDate} onClick={() => upload(pending, docDate)}>
              {busy ? "Uploading…" : "Upload"}
            </button>
            <button type="button" className={btnSecondary} disabled={busy} onClick={() => { setPending(null); setDocDate(""); }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {busy && (
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-gray-200 sm:w-48"
          role="progressbar"
          aria-label={`Uploading ${label}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div className="h-full bg-[#F3C625] transition-all" style={{ width: `${Math.max(progress, 5)}%` }} />
        </div>
      )}
      {error && (
        <p role="alert" className="text-[13px] font-medium text-red-700">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="text-[13px] font-medium text-green-800">
          Uploaded. Our team will check it.
        </p>
      )}
    </div>
  );
}

/** Any other document (choose the type and, for the order customer, whose it is). */
function ExtraUpload() {
  const { ctx } = useRegistration();
  const isLink = ctx.mode === "link";
  const [docType, setDocType] = useState("");
  const [personId, setPersonId] = useState(isLink ? String(ctx.persons[0]?.personId ?? "") : "");
  const isPersonDoc = PERSON_DOC_TYPES.includes(docType);

  const typeOptions = (isLink ? PERSON_DOC_TYPES : [...PERSON_DOC_TYPES, ...COMPANY_DOC_TYPES]).map((t) => ({
    value: t,
    label: `${docLabel(t)}${!isLink && COMPANY_DOC_TYPES.includes(t) ? " (company)" : ""}`,
  }));
  const ready = docType && (!isPersonDoc || personId);

  return (
    <Card title="Upload another document" subtitle="Only if your Bizpole contact asked for something that isn't listed above." headingLevel={3}>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Type of document" value={docType} onChange={setDocType} options={typeOptions} placeholder="Choose type" />
        {!isLink && isPersonDoc && (
          <SelectField
            label="Whose document?"
            value={personId}
            onChange={setPersonId}
            options={ctx.persons.map((p) => ({ value: String(p.personId), label: personName(p) }))}
            placeholder="Choose person"
          />
        )}
      </div>
      {ready ? (
        <div className="mt-3">
          <Uploader
            key={`${docType}-${personId}`}
            docType={docType}
            personId={isPersonDoc ? Number(personId) : null}
            label={docLabel(docType)}
            primary
            buttonText="Choose file"
          />
        </div>
      ) : (
        !isLink &&
        isPersonDoc &&
        ctx.persons.length === 0 && (
          <Notice tone="info" className="mt-3">
            Add the person in People first.
          </Notice>
        )
      )}
    </Card>
  );
}
