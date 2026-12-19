// Plain-language labels and lookups for the company registration pages.
// Codes follow the server contract §7 (stage, entityType, docType, roles) and the server's
// src/services/companyRegistration/stateCodes.js (2-letter state codes).

export const STAGES = [
  { code: "NAME", label: "Company name", short: "Name", customerText: "We are getting your company name approved." },
  { code: "KYC", label: "Your details & documents", short: "Details", customerText: "Fill in the details and upload the documents below." },
  { code: "CCF", label: "Review form", short: "Review", customerText: "We prepare a confirmation form with everything that will be filed, for you to check." },
  { code: "SIGN", label: "Sign", short: "Sign", customerText: "Every director checks the confirmation form and signs it online with a one-time code." },
  { code: "DSC", label: "Digital signatures", short: "DSC", customerText: "Digital signatures are being made for the directors." },
  { code: "MCA", label: "Filing with MCA", short: "Filing", customerText: "Our team is filing your application with the Ministry of Corporate Affairs." },
  { code: "TRACKING", label: "Approval", short: "Approval", customerText: "Your application is with the Registrar. We'll tell you as soon as it's approved." },
  { code: "DONE", label: "Registered", short: "Done", customerText: "Your company is registered." },
];

export const stageIndex = (code) => STAGES.findIndex((s) => s.code === String(code || "").toUpperCase());
export const stageMeta = (code) => STAGES[stageIndex(code)] || null;

export const ENTITY_LABELS = {
  PVT: "Private Limited Company",
  OPC: "One Person Company",
  LLP: "Limited Liability Partnership",
};
export const NAME_SUFFIX = { PVT: "Private Limited", OPC: "(OPC) Private Limited", LLP: "LLP" };

/** Plural noun for the people of an entity type. */
export const peopleNoun = (entityType) => (entityType === "LLP" ? "partners" : "directors");

export const ROLE_LABELS = {
  isDirector: "Director",
  isSubscriber: "Shareholder",
  isDesignatedPartner: "Designated partner",
  isNominee: "Nominee",
  isAuthorisedSignatory: "Authorised signatory",
};

/** Roles offered per entity type (contract §9.1 `roles`). */
export const rolesFor = (entityType) => {
  if (entityType === "LLP") return ["isDesignatedPartner", "isAuthorisedSignatory"];
  if (entityType === "OPC") return ["isDirector", "isSubscriber", "isNominee"];
  return ["isDirector", "isSubscriber"];
};

export const PERSON_DOC_TYPES = ["pan", "aadhaar", "passport", "photo", "bank_statement"];
export const COMPANY_DOC_TYPES = ["office_bill", "utility_bill", "noc", "rent_agreement", "other"];

export const DOC_LABELS = {
  pan: { label: "PAN card", hint: "Front side, all four corners visible." },
  aadhaar: { label: "Aadhaar card", hint: "Both sides in one file. You may mask the first 8 digits." },
  passport: { label: "Passport", hint: "Front and back pages." },
  photo: { label: "Passport-size photo", hint: "Recent colour photo, plain background." },
  bank_statement: {
    label: "Address proof (bank statement / utility bill)",
    hint: "In your own name, not older than 2 months.",
  },
  office_bill: { label: "Office electricity bill", hint: "Latest bill for the office address, not older than 2 months." },
  utility_bill: { label: "Office utility bill (water / gas / phone)", hint: "Not older than 2 months." },
  noc: { label: "NOC from the property owner", hint: "Signed by the owner, allowing the office to be used." },
  rent_agreement: { label: "Rent agreement", hint: "Signed copy for the office premises." },
  approval_letter: { label: "Name approval letter", hint: "" },
  other: { label: "Other document", hint: "" },
};
export const docLabel = (t) => DOC_LABELS[t]?.label || String(t || "Document").replace(/_/g, " ");
/** Documents that need the date printed on them (age checks, rule V-OFF-02). */
export const DATED_DOC_TYPES = new Set(["office_bill", "utility_bill", "bank_statement"]);

export const OWNERSHIP_OPTIONS = [
  { value: "owned", label: "Owned by the company / a director" },
  { value: "rented", label: "Rented" },
  { value: "family", label: "Owned by a family member" },
  { value: "other", label: "Other" },
];

export const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export const STATES = [
  ["AN", "Andaman and Nicobar Islands"], ["AP", "Andhra Pradesh"], ["AR", "Arunachal Pradesh"], ["AS", "Assam"],
  ["BR", "Bihar"], ["CH", "Chandigarh"], ["CG", "Chhattisgarh"], ["DH", "Dadra and Nagar Haveli and Daman and Diu"],
  ["DL", "Delhi"], ["GA", "Goa"], ["GJ", "Gujarat"], ["HR", "Haryana"], ["HP", "Himachal Pradesh"],
  ["JK", "Jammu and Kashmir"], ["JH", "Jharkhand"], ["KA", "Karnataka"], ["KL", "Kerala"], ["LA", "Ladakh"],
  ["LD", "Lakshadweep"], ["MP", "Madhya Pradesh"], ["MH", "Maharashtra"], ["MN", "Manipur"], ["ML", "Meghalaya"],
  ["MZ", "Mizoram"], ["NL", "Nagaland"], ["OD", "Odisha"], ["PY", "Puducherry"], ["PB", "Punjab"],
  ["RJ", "Rajasthan"], ["SK", "Sikkim"], ["TN", "Tamil Nadu"], ["TS", "Telangana"], ["TR", "Tripura"],
  ["UP", "Uttar Pradesh"], ["UK", "Uttarakhand"], ["WB", "West Bengal"],
].map(([value, label]) => ({ value, label }));

export const REVIEW_STATUS = {
  pending: { label: "Being checked", tone: "amber" },
  verified: { label: "Accepted", tone: "green" },
  rejected: { label: "Please upload again", tone: "red" },
  needs_reupload: { label: "Please upload again", tone: "red" },
  missing: { label: "Not uploaded", tone: "gray" },
};

/** Workspace sections, in the order a customer fills them. */
export const SECTIONS = [
  { key: "overview", label: "Overview" },
  { key: "company", label: "Company & name", companyOnly: true },
  { key: "office", label: "Registered office", companyOnly: true },
  { key: "capital", label: "Capital & shares", companyOnly: true },
  { key: "people", label: "People" },
  { key: "documents", label: "Documents" },
];

/** Which section a validation path / rule belongs to. */
export function sectionForIssue(issue) {
  const path = String(issue?.path || "");
  const rule = String(issue?.rule || "");
  if (path.startsWith("persons") || rule.startsWith("V-DIR") || rule.startsWith("V-SUB")) return "people";
  if (path.startsWith("office") || rule === "V-OFF-01") return "office";
  if (path.startsWith("capital") || rule.startsWith("V-CAP")) return "capital";
  if (path.startsWith("documents") || rule === "V-DOC-01" || rule === "V-OFF-02" || rule === "V-OFF-03") return "documents";
  if (path.startsWith("company") || rule.startsWith("V-NAME") || rule.startsWith("V-NIC")) return "company";
  return null;
}

// Rules a customer cannot act on (staff-side checks); hidden from the customer's to-do list.
export const STAFF_ONLY_RULES = new Set(["V-AI-01", "V-NAME-02", "V-NIC-01"]);

export const formatDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export const formatRupees = (n) =>
  n === null || n === undefined || n === "" || Number.isNaN(Number(n))
    ? "—"
    : `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const personName = (p) =>
  [p?.firstName, p?.middleName, p?.lastName].filter(Boolean).join(" ").trim() || "New person";

/** Does this viewer still have to sign the confirmation form? (nav badge + overview card) */
export const ccfNeedsMe = (ccf) => Boolean(ccf && ccf.status === "sent" && Array.isArray(ccf.signAs) && ccf.signAs.length > 0);

/** Stages after the confirmation form is signed (read-only progress view). */
export const isPostSignStage = (stage) => ["DSC", "MCA", "TRACKING", "DONE"].includes(String(stage || "").toUpperCase());
