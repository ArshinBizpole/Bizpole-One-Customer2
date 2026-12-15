// People on the registration (directors / shareholders / partners / nominee).
// Portal (order customer): everyone, add / edit / remove, roles. Link (director): only their own
// row (the server returns nothing else, §14.2) and no roles / shares / DSC fields (§16.3).
// PAN / Aadhaar / passport are write-only: only `masked` ever reaches the browser (§14.3).
import { useCallback, useId, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Plus, Trash2, UserRound } from "lucide-react";
import ConfirmMsg from "../../components/ConfirmMsg";
import { messageForError } from "../../api/CompanyRegistrationApi";
import { useRegistration, useSectionSave, ConflictNotice, SaveBar } from "../../components/companyRegistration/RegistrationContext";
import { useDirtyForm, clean } from "../../components/companyRegistration/useDirtyForm";
import { Card, Chip, Notice, SelectField, TextField, btnDanger, btnLink, btnPrimary, btnSecondary } from "../../components/companyRegistration/CregUi";
import AddressFields, { EMPTY_ADDRESS, addressErrors, addressFrom, addressPayload } from "../../components/companyRegistration/AddressFields";
import MaskedIdInput, { idError } from "../../components/companyRegistration/MaskedIdInput";
import OtpDialog from "../../components/companyRegistration/OtpDialog";
import { GENDER_OPTIONS, ROLE_LABELS, peopleNoun, personName, rolesFor } from "../../components/companyRegistration/cregLabels";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const todayIso = () => new Date().toISOString().slice(0, 10);
const ageOn = (dob) => {
  const d = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
};

const defaultRoles = (entityType) =>
  entityType === "LLP"
    ? { isDirector: false, isSubscriber: false, isDesignatedPartner: true, isNominee: false, isAuthorisedSignatory: false }
    : { isDirector: true, isSubscriber: true, isDesignatedPartner: false, isNominee: false, isAuthorisedSignatory: false };

const formFromPerson = (p, entityType) => {
  const present = addressFrom(p?.presentAddress);
  const permanent = p?.permanentAddress ? addressFrom(p.permanentAddress) : { ...EMPTY_ADDRESS };
  return {
    roles: { ...defaultRoles(entityType), ...(p?.roles || {}) },
    firstName: p?.firstName || "",
    middleName: p?.middleName || "",
    lastName: p?.lastName || "",
    fatherFirstName: p?.fatherFirstName || "",
    fatherMiddleName: p?.fatherMiddleName || "",
    fatherLastName: p?.fatherLastName || "",
    dob: p?.dob || "",
    gender: p?.gender || "",
    nationality: p?.nationality || "Indian",
    placeOfBirth: p?.placeOfBirth || "",
    isResidentIndia: p?.isResidentIndia ?? true,
    din: p?.din || "",
    email: p?.email || "",
    mobile: p?.mobile || "",
    occupation: p?.occupation || "",
    education: p?.education || "",
    presentAddress: present,
    permanentSame: !p?.permanentAddress || JSON.stringify(addressFrom(p.permanentAddress)) === JSON.stringify(present),
    permanentAddress: permanent,
    hasValidDsc: Boolean(p?.hasValidDsc),
  };
};

/** Server field errors like "presentAddress.pinCode" → { presentAddress: { pinCode } }, rest flat. */
const splitErrors = (fe) => {
  const flat = {};
  const present = {};
  const permanent = {};
  Object.entries(fe || {}).forEach(([k, v]) => {
    if (k.startsWith("presentAddress.")) present[k.slice(15)] = v;
    else if (k.startsWith("permanentAddress.")) permanent[k.slice(17)] = v;
    else flat[k] = v;
  });
  return { flat, present, permanent };
};

export default function PeopleForm() {
  const { ctx, client, patchCtx, readOnly, reload, refreshSoft, authLost } = useRegistration();
  const isLink = ctx.mode === "link";
  const canManage = ctx.viewer.canManagePeople && !readOnly;
  const [openId, setOpenId] = useState(isLink ? ctx.persons[0]?.personId ?? null : null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [listError, setListError] = useState("");
  const [listConflict, setListConflict] = useState(false);
  const noun = peopleNoun(ctx.entityType);

  const issuesFor = (pid) => ctx.missing.errors.filter((e) => String(e.personId ?? "") === String(pid));

  const confirmRemove = async () => {
    const p = removing;
    if (!p) return;
    setListError("");
    try {
      const data = await client.removePerson(p.personId, ctx.dataVersion);
      patchCtx((prev) => ({
        ...prev,
        persons: prev.persons.filter((x) => x.personId !== p.personId),
        dataVersion: Number(data?.dataVersion) || prev.dataVersion,
      }));
      if (openId === p.personId) setOpenId(null);
      refreshSoft();
    } catch (err) {
      if (authLost(err)) return;
      if (err.code === "VERSION_CONFLICT") setListConflict(true);
      else setListError(messageForError(err));
    } finally {
      setRemoving(null);
    }
  };

  if (isLink) {
    const me = ctx.persons[0];
    if (!me) return <Notice tone="error">We couldn't load your details. Please refresh the page.</Notice>;
    return <PersonEditor person={me} issues={issuesFor(me.personId)} onDone={null} />;
  }

  return (
    <div className="flex flex-col gap-3">
      {listConflict && <ConflictNotice onReload={reload} onDismiss={() => setListConflict(false)} />}
      {listError && <Notice tone="error">{listError}</Notice>}

      <Card
        title="People"
        subtitle={
          ctx.entityType === "OPC"
            ? "One director, one shareholder (can be the same person) and one nominee."
            : ctx.entityType === "LLP"
              ? "At least two designated partners. At least one must live in India."
              : "At least two directors and two shareholders (the same people can be both). At least one director must live in India."
        }
        right={
          canManage && !adding ? (
            <button
              type="button"
              className={btnSecondary}
              onClick={() => {
                setAdding(true);
                setOpenId(null);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add person
            </button>
          ) : null
        }
      >
        {ctx.persons.length === 0 && !adding ? (
          <div className="py-6 text-center">
            <UserRound className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
            <p className="mt-2 text-[14px] text-gray-700">No {noun} added yet.</p>
            {canManage && (
              <button type="button" className={`${btnPrimary} mt-3`} onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add the first person
              </button>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {ctx.persons.map((p) => {
              const open = openId === p.personId;
              const issues = issuesFor(p.personId);
              return (
                <li key={p.personId} className="rounded-xl ring-1 ring-gray-200">
                  <div className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-gray-900">{personName(p)}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {Object.entries(ROLE_LABELS)
                          .filter(([k]) => p.roles?.[k])
                          .map(([k, label]) => (
                            <Chip key={k} tone="navy">
                              {label}
                            </Chip>
                          ))}
                        {issues.length > 0 ? (
                          <Chip tone="red">
                            {issues.length} to fill
                          </Chip>
                        ) : (
                          <Chip tone="green">Details complete</Chip>
                        )}
                        {p.pan?.present && (
                          <span className="font-mono text-[12px] text-gray-500">
                            PAN {p.pan.masked}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={btnSecondary}
                      aria-expanded={open}
                      aria-controls={`creg-person-${p.personId}`}
                      onClick={() => {
                        setOpenId(open ? null : p.personId);
                        setAdding(false);
                      }}
                    >
                      {open ? "Close" : readOnly ? "View" : "Edit"}
                      {open ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                  {open && (
                    <div id={`creg-person-${p.personId}`} className="border-t border-gray-100 p-3 sm:p-4">
                      <PersonEditor person={p} issues={issues} onDone={() => setOpenId(null)} embedded />
                      {canManage && (
                        <div className="mt-4 border-t border-gray-100 pt-4">
                          <button type="button" className={btnDanger} onClick={() => setRemoving(p)}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove {personName(p)}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
            {adding && (
              <li className="rounded-xl p-3 ring-2 ring-[#F3C625] sm:p-4">
                <h3 className="mb-3 text-[15px] font-semibold text-[#1E2746]">New person</h3>
                <PersonEditor
                  person={null}
                  issues={[]}
                  embedded
                  onDone={(created) => {
                    setAdding(false);
                    if (created?.personId) setOpenId(created.personId);
                  }}
                />
              </li>
            )}
          </ul>
        )}
      </Card>

      <ConfirmMsg
        open={Boolean(removing)}
        title="Remove this person?"
        message={removing ? `${personName(removing)} will be removed from this registration.` : ""}
        description="Their uploaded documents stay with Bizpole for our records. You can add them again later."
        confirmText="Remove"
        cancelText="Keep"
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}

/** Edit (or create, when `person` is null) one person. */
function PersonEditor({ person, issues, onDone, embedded = false }) {
  const { ctx, client, patchCtx, readOnly, reload, refreshSoft } = useRegistration();
  const isLink = ctx.mode === "link";
  const isNew = !person;
  const pid = person?.personId ?? null;
  const entityType = ctx.entityType;
  const sectionKey = `person-${pid ?? "new"}`;

  const initial = useMemo(() => formFromPerson(person, entityType), [person, entityType]);
  const { form, setForm, set, base, dirty: fieldsDirty, commit } = useDirtyForm(sectionKey, initial);

  // Write-only ids: typed fresh, sent once.
  const [ids, setIds] = useState({ pan: "", aadhaar: "", passport: "" });
  const [idEditing, setIdEditing] = useState({ pan: false, aadhaar: false, passport: false });
  const idsDirty = Boolean(ids.pan || ids.aadhaar || ids.passport);
  const dirty = fieldsDirty || idsDirty;

  const [otpFor, setOtpFor] = useState(null); // "sms" | "email"
  const [verifyMsg, setVerifyMsg] = useState("");
  const [localErrors, setLocalErrors] = useState({});

  const request = useCallback(
    (body) => (isNew ? client.addPerson(body) : client.savePerson(pid, body)),
    [client, isNew, pid],
  );
  const onSaved = useCallback(
    (data) => {
      const saved = data?.person;
      if (saved) {
        patchCtx((prev) => ({
          ...prev,
          persons: isNew ? [...prev.persons, saved] : prev.persons.map((x) => (x.personId === saved.personId ? saved : x)),
        }));
        commit(formFromPerson(saved, entityType));
      }
      setIds({ pan: "", aadhaar: "", passport: "" });
      setIdEditing({ pan: false, aadhaar: false, passport: false });
      if (isNew) onDone?.(saved);
    },
    [patchCtx, commit, entityType, isNew, onDone],
  );
  const { save, saving, error, setError, fieldErrors, conflict, setConflict, savedAt } = useSectionSave(sectionKey, request, onSaved);

  const isIndian = String(form.nationality || "").trim().toLowerCase() === "indian";
  const roleKeys = rolesFor(entityType);
  const fe = splitErrors({ ...fieldErrors, ...localErrors });

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "Enter the first name as on PAN.";
    if (!form.lastName.trim()) e.lastName = "Enter the last name as on PAN. If there is none, repeat the first name.";
    if (form.dob) {
      if (form.dob > todayIso()) e.dob = "Date of birth can't be in the future.";
      else if ((form.roles.isDirector || form.roles.isDesignatedPartner || form.roles.isNominee) && ageOn(form.dob) < 18)
        e.dob = "Directors and partners must be at least 18 years old.";
    }
    if (form.email && !EMAIL_RE.test(form.email.trim())) e.email = "Enter a valid e-mail address.";
    if (form.mobile && !/^[6-9][0-9]{9}$/.test(form.mobile)) e.mobile = "Enter a 10-digit mobile number.";
    if (form.din && !/^[0-9]{8}$/.test(form.din)) e.din = "DIN has 8 digits.";
    ["pan", "aadhaar", "passport"].forEach((k) => {
      const m = idError(k, ids[k]);
      if (m) e[k] = m;
    });
    if (!isLink && !roleKeys.some((k) => form.roles[k])) e.roles = "Choose at least one role.";
    const pa = addressErrors(form.presentAddress, { required: false });
    Object.entries(pa).forEach(([k, v]) => (e[`presentAddress.${k}`] = v));
    if (!form.permanentSame) {
      const pe = addressErrors(form.permanentAddress, { required: false });
      Object.entries(pe).forEach(([k, v]) => (e[`permanentAddress.${k}`] = v));
    }
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!dirty || readOnly) return;
    const e = validate();
    setLocalErrors(e);
    if (Object.keys(e).length) {
      setError("Please correct the highlighted fields.");
      return;
    }
    const body = {};
    const simple = [
      "firstName", "middleName", "lastName", "fatherFirstName", "fatherMiddleName", "fatherLastName",
      "dob", "gender", "nationality", "placeOfBirth", "din", "email", "mobile", "occupation", "education",
    ];
    simple.forEach((k) => {
      if (isNew || form[k] !== base[k]) body[k] = clean(form[k]);
    });
    if (isNew || form.isResidentIndia !== base.isResidentIndia) body.isResidentIndia = Boolean(form.isResidentIndia);
    const presentChanged = JSON.stringify(form.presentAddress) !== JSON.stringify(base.presentAddress);
    const hasPresent = Boolean(form.presentAddress.line1.trim() || form.presentAddress.city.trim() || form.presentAddress.pinCode);
    if (presentChanged || (isNew && hasPresent)) body.presentAddress = hasPresent ? addressPayload(form.presentAddress) : null;
    const permanentNow = form.permanentSame ? (hasPresent ? addressPayload(form.presentAddress) : null) : addressPayload(form.permanentAddress);
    const permanentWas = base.permanentSame ? (base.presentAddress.line1 ? addressPayload(base.presentAddress) : null) : addressPayload(base.permanentAddress);
    if (isNew ? permanentNow : JSON.stringify(permanentNow) !== JSON.stringify(permanentWas)) body.permanentAddress = permanentNow;
    if (!isLink) {
      if (isNew || JSON.stringify(form.roles) !== JSON.stringify(base.roles)) body.roles = form.roles;
      if (isNew || form.hasValidDsc !== base.hasValidDsc) body.hasValidDsc = Boolean(form.hasValidDsc);
    }
    ["pan", "aadhaar", "passport"].forEach((k) => {
      if (ids[k]) body[k] = ids[k];
    });
    save(body);
  };

  const contactRow = (channel) => {
    const key = channel === "sms" ? "mobile" : "email";
    const savedValue = person?.[key] || "";
    const verifiedAt = channel === "sms" ? person?.mobileVerifiedAt : person?.emailVerifiedAt;
    const unchanged = savedValue && form[key] === savedValue;
    if (!savedValue || !unchanged) {
      return form[key] ? <span className="text-[12px] text-gray-600">Save, then verify this {key === "email" ? "e-mail" : "number"}.</span> : null;
    }
    if (verifiedAt) {
      return (
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-green-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Verified
        </span>
      );
    }
    if (readOnly) return <span className="text-[12px] text-gray-600">Not verified</span>;
    return (
      <button type="button" className={btnLink} onClick={() => { setVerifyMsg(""); setOtpFor(channel); }}>
        Verify {key === "email" ? "e-mail" : "mobile"}
      </button>
    );
  };

  const Wrapper = embedded ? "div" : Card;
  const wrapperProps = embedded
    ? { className: "flex flex-col gap-5" }
    : { title: "Your details", subtitle: "Enter them exactly as on your PAN card. Saved details are kept even if you close this page.", className: "flex flex-col gap-5" };

  return (
    <form onSubmit={submit} noValidate>
      {conflict && (
        <div className="mb-3">
          <ConflictNotice onReload={reload} onDismiss={() => setConflict(false)} />
        </div>
      )}
      <Wrapper {...wrapperProps}>
        {issues?.length > 0 && !readOnly && (
          <Notice tone="warning" title="Still needed">
            <ul className="list-disc pl-5">
              {issues.map((i) => (
                <li key={`${i.rule}-${i.path}`}>{i.message}</li>
              ))}
            </ul>
          </Notice>
        )}
        {verifyMsg && <Notice tone="success">{verifyMsg}</Notice>}

        {!isLink && (
          <fieldset>
            <legend className="mb-2 text-[14px] font-medium text-gray-800">
              Role in the company <span className="text-red-600" aria-hidden="true">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {roleKeys.map((k) => (
                <label
                  key={k}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-3 text-[14px] focus-within:ring-2 focus-within:ring-[#F3C625] ${
                    form.roles[k] ? "border-[#E0AE00] bg-[#FFF8DC]" : "border-gray-300 bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#1E2746]"
                    checked={Boolean(form.roles[k])}
                    disabled={readOnly}
                    onChange={(e) => set("roles")({ ...form.roles, [k]: e.target.checked })}
                  />
                  {ROLE_LABELS[k]}
                </label>
              ))}
            </div>
            {fe.flat.roles && <p className="mt-1 text-[12px] font-medium text-red-700">{fe.flat.roles}</p>}
          </fieldset>
        )}

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-[15px] font-semibold text-gray-900 sm:col-span-3">Name (as on PAN)</legend>
          <TextField label="First name" required value={form.firstName} onChange={set("firstName")} error={fe.flat.firstName} maxLength={100} autoComplete="given-name" disabled={readOnly} />
          <TextField label="Middle name" value={form.middleName} onChange={set("middleName")} error={fe.flat.middleName} maxLength={100} autoComplete="additional-name" disabled={readOnly} />
          <TextField label="Last name" required value={form.lastName} onChange={set("lastName")} error={fe.flat.lastName} maxLength={100} autoComplete="family-name" disabled={readOnly} />
          <TextField label="Father's first name" value={form.fatherFirstName} onChange={set("fatherFirstName")} error={fe.flat.fatherFirstName} maxLength={100} disabled={readOnly} />
          <TextField label="Father's middle name" value={form.fatherMiddleName} onChange={set("fatherMiddleName")} error={fe.flat.fatherMiddleName} maxLength={100} disabled={readOnly} />
          <TextField label="Father's last name" value={form.fatherLastName} onChange={set("fatherLastName")} error={fe.flat.fatherLastName} maxLength={100} disabled={readOnly} />
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-[15px] font-semibold text-gray-900 sm:col-span-2">Personal details</legend>
          <TextField label="Date of birth" type="date" max={todayIso()} value={form.dob} onChange={set("dob")} error={fe.flat.dob} autoComplete="bday" disabled={readOnly} />
          <SelectField label="Gender" value={form.gender} onChange={set("gender")} options={GENDER_OPTIONS} error={fe.flat.gender} disabled={readOnly} />
          <YesNo
            legend="Indian citizen?"
            value={isIndian}
            disabled={readOnly}
            onChange={(yes) => set("nationality")(yes ? "Indian" : "")}
          />
          {!isIndian && (
            <TextField label="Nationality" required value={form.nationality} onChange={set("nationality")} error={fe.flat.nationality} maxLength={50} disabled={readOnly} />
          )}
          <YesNo
            legend="Lived in India for 182 days or more in the last 12 months?"
            value={Boolean(form.isResidentIndia)}
            disabled={readOnly}
            onChange={(yes) => set("isResidentIndia")(yes)}
          />
          <TextField label="Place of birth" value={form.placeOfBirth} onChange={set("placeOfBirth")} error={fe.flat.placeOfBirth} maxLength={100} disabled={readOnly} />
          <TextField label="Occupation" value={form.occupation} onChange={set("occupation")} error={fe.flat.occupation} hint="E.g. Business, Salaried, Professional, Student." maxLength={100} disabled={readOnly} />
          <TextField label="Highest education" value={form.education} onChange={set("education")} error={fe.flat.education} hint="E.g. Graduate, Post-graduate, 12th." maxLength={100} disabled={readOnly} />
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-1 text-[15px] font-semibold text-gray-900 sm:col-span-2">ID numbers</legend>
          <p className="-mt-2 text-[12px] text-gray-600 sm:col-span-2">
            Stored encrypted. For your safety we only ever show the last few characters.
          </p>
          <MaskedIdInput
            kind="pan"
            saved={person?.pan}
            value={ids.pan}
            onChange={(v) => setIds((s) => ({ ...s, pan: v }))}
            editing={idEditing.pan}
            onEditingChange={(v) => setIdEditing((s) => ({ ...s, pan: v }))}
            error={fe.flat.pan}
            required={isIndian}
            disabled={readOnly}
          />
          {isIndian ? (
            <MaskedIdInput
              kind="aadhaar"
              saved={person?.aadhaar}
              value={ids.aadhaar}
              onChange={(v) => setIds((s) => ({ ...s, aadhaar: v }))}
              editing={idEditing.aadhaar}
              onEditingChange={(v) => setIdEditing((s) => ({ ...s, aadhaar: v }))}
              error={fe.flat.aadhaar}
              disabled={readOnly}
              hint="Needed if you don't have a DIN yet."
            />
          ) : (
            <MaskedIdInput
              kind="passport"
              saved={person?.passport}
              value={ids.passport}
              onChange={(v) => setIds((s) => ({ ...s, passport: v }))}
              editing={idEditing.passport}
              onEditingChange={(v) => setIdEditing((s) => ({ ...s, passport: v }))}
              error={fe.flat.passport}
              required
              disabled={readOnly}
            />
          )}
          <TextField
            label="DIN (only if you already have one)"
            value={form.din}
            onChange={(v) => set("din")(v.replace(/\D/g, "").slice(0, 8))}
            error={fe.flat.din}
            hint="Director Identification Number, 8 digits."
            inputMode="numeric"
            disabled={readOnly}
          />
          {!isLink && (
            <label className="flex min-h-[44px] items-center gap-2 self-end text-[14px] text-gray-800">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#1E2746]"
                checked={form.hasValidDsc}
                disabled={readOnly}
                onChange={(e) => set("hasValidDsc")(e.target.checked)}
              />
              Already has a valid digital signature (DSC)
            </label>
          )}
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-1 text-[15px] font-semibold text-gray-900 sm:col-span-2">Contact</legend>
          <p className="-mt-2 text-[12px] text-gray-600 sm:col-span-2">Each person needs their own e-mail and mobile. MCA sends codes to them.</p>
          <div>
            <TextField
              label="Mobile"
              type="tel"
              inputMode="numeric"
              autoComplete={isLink ? "tel-national" : "off"}
              value={form.mobile}
              onChange={(v) => set("mobile")(v.replace(/\D/g, "").slice(0, 10))}
              error={fe.flat.mobile}
              hint="10 digits, without +91."
              disabled={readOnly}
            />
            <div className="mt-1 min-h-[24px]">{contactRow("sms")}</div>
          </div>
          <div>
            <TextField
              label="E-mail"
              type="email"
              inputMode="email"
              autoComplete={isLink ? "email" : "off"}
              value={form.email}
              onChange={set("email")}
              error={fe.flat.email}
              maxLength={150}
              disabled={readOnly}
            />
            <div className="mt-1 min-h-[24px]">{contactRow("email")}</div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-[15px] font-semibold text-gray-900">Present address</legend>
          <AddressFields
            value={form.presentAddress}
            onChange={(a) => set("presentAddress")(a)}
            errors={fe.present}
            disabled={readOnly}
            idPrefix={`p${pid ?? "new"}-present`}
            required={false}
          />
          <label className="mt-3 flex min-h-[44px] items-center gap-2 text-[14px] text-gray-800">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#1E2746]"
              checked={form.permanentSame}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, permanentSame: e.target.checked }))}
            />
            Permanent address is the same
          </label>
          {!form.permanentSame && (
            <div className="mt-3">
              <h4 className="mb-3 text-[14px] font-semibold text-gray-900">Permanent address</h4>
              <AddressFields
                value={form.permanentAddress}
                onChange={(a) => set("permanentAddress")(a)}
                errors={fe.permanent}
                disabled={readOnly}
                idPrefix={`p${pid ?? "new"}-permanent`}
                required={false}
              />
            </div>
          )}
        </fieldset>

        {!readOnly && (
          <div className="flex flex-col gap-2">
            <SaveBar saving={saving} error={error} savedAt={savedAt} dirty={dirty} disabled={!dirty} label={isNew ? "Add person" : "Save"} />
            {isNew && (
              <button type="button" className={`${btnSecondary} w-full sm:w-auto sm:self-end`} onClick={() => onDone?.(null)} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        )}
      </Wrapper>

      {!isNew && (
        <OtpDialog
          open={Boolean(otpFor)}
          title={otpFor === "sms" ? "Verify mobile number" : "Verify e-mail"}
          channels={otpFor ? [{ channel: otpFor, sentTo: otpFor === "sms" ? person?.mobile : person?.email }] : []}
          intro={isLink ? null : `${personName(person)} will receive the code. Ask them to share it with you.`}
          onSend={(channel) => client.sendContactOtp(pid, channel)}
          onVerify={(channel, otp) => client.verifyContact(pid, channel, otp)}
          onVerified={(data) => {
            const updated = data?.person;
            if (updated) patchCtx((prev) => ({ ...prev, persons: prev.persons.map((x) => (x.personId === updated.personId ? updated : x)) }));
            setVerifyMsg(otpFor === "sms" ? "Mobile number verified." : "E-mail verified.");
            setOtpFor(null);
            refreshSoft();
          }}
          onClose={() => setOtpFor(null)}
        />
      )}
    </form>
  );
}

function YesNo({ legend, value, onChange, disabled }) {
  const name = useId();
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1 text-[14px] font-medium text-gray-800">{legend}</legend>
      <div className="flex gap-2">
        {[
          [true, "Yes"],
          [false, "No"],
        ].map(([v, label]) => (
          <label
            key={label}
            className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[14px] font-medium focus-within:ring-2 focus-within:ring-[#F3C625] ${
              value === v ? "border-[#E0AE00] bg-[#FFF8DC] text-[#1E2746]" : "border-gray-300 bg-white text-gray-700"
            } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
          >
            <input
              type="radio"
              name={name}
              className="h-4 w-4 accent-[#1E2746]"
              checked={value === v}
              disabled={disabled}
              onChange={() => onChange(v)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
