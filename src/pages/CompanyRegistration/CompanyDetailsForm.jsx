// Company-level sections for the order's customer (portal only; link holders never see these):
//   CompanySection — proposed names + meaning, what the business does, company contacts (PUT /company)
//   OfficeSection  — registered office address + ownership (PUT /office)
//   CapitalSection — capital and each shareholder's / partner's share (PUT /capital)
import { useCallback, useState } from "react";
import { useRegistration, useSectionSave, ConflictNotice, SaveBar } from "../../components/companyRegistration/RegistrationContext";
import { useDirtyForm, clean, numOrNull } from "../../components/companyRegistration/useDirtyForm";
import { Card, Notice, SelectField, TextArea, TextField, inputCls, btnLink } from "../../components/companyRegistration/CregUi";
import AddressFields, { addressErrors, addressFrom, addressPayload } from "../../components/companyRegistration/AddressFields";
import { NAME_SUFFIX, OWNERSHIP_OPTIONS, formatRupees, personName } from "../../components/companyRegistration/cregLabels";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ── Company & name ───────────────────────────────────────────────────────────

export function CompanySection() {
  const { client, ctx, patchCtx, readOnly, reload } = useRegistration();
  const reg = ctx.registration;
  const suffix = NAME_SUFFIX[ctx.entityType] || NAME_SUFFIX.PVT;
  const nameLocked = Boolean(reg.approvedName);
  const nameOnly = ctx.scope === "NAME_ONLY";

  const { form, set, changed, dirty, commit } = useDirtyForm("company", {
    proposedName1: reg.proposedName1 || "",
    nameSignificance1: reg.nameSignificance1 || "",
    proposedName2: reg.proposedName2 || "",
    nameSignificance2: reg.nameSignificance2 || "",
    businessDescription: reg.businessDescription || "",
    companyEmail: reg.companyEmail || "",
    companyPhone: reg.companyPhone || "",
  });

  const onSaved = useCallback(
    (data) => {
      const r = data?.registration || {};
      patchCtx((prev) => ({ ...prev, registration: { ...prev.registration, ...r } }));
      commit({
        proposedName1: r.proposedName1 ?? form.proposedName1,
        nameSignificance1: r.nameSignificance1 ?? form.nameSignificance1,
        proposedName2: r.proposedName2 ?? form.proposedName2,
        nameSignificance2: r.nameSignificance2 ?? form.nameSignificance2,
        businessDescription: r.businessDescription ?? form.businessDescription,
        companyEmail: r.companyEmail ?? form.companyEmail,
        companyPhone: r.companyPhone ?? form.companyPhone,
      });
    },
    [patchCtx, commit, form],
  );
  const { save, saving, error, fieldErrors, conflict, setConflict, savedAt } = useSectionSave("company", client.saveCompany, onSaved);

  const localErrors = {};
  if (form.companyEmail && !EMAIL_RE.test(form.companyEmail.trim())) localErrors.companyEmail = "Enter a valid e-mail address.";
  if (form.companyPhone && !/^[6-9][0-9]{9}$/.test(form.companyPhone)) localErrors.companyPhone = "Enter a 10-digit mobile number.";
  if (form.proposedName1 && form.proposedName2 && form.proposedName1.trim().toLowerCase() === form.proposedName2.trim().toLowerCase())
    localErrors.proposedName2 = "Choose a different second name.";
  const errs = { ...fieldErrors, ...localErrors };

  const suffixWarn = (v) =>
    v && !v.trim().toLowerCase().endsWith(suffix.toLowerCase()) ? `Names must end with "${suffix}".` : undefined;

  const submit = (e) => {
    e.preventDefault();
    if (Object.keys(localErrors).length || !dirty) return;
    const body = {};
    changed.forEach((k) => (body[k] = clean(form[k])));
    save(body);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {conflict && <ConflictNotice onReload={reload} onDismiss={() => setConflict(false)} />}

      <Card
        title="Company name"
        subtitle={
          nameLocked
            ? "Your company name has been approved."
            : `Give two names in order of preference. The Registrar checks the first one first. Each must end with "${suffix}".`
        }
      >
        {nameLocked ? (
          <p className="rounded-xl bg-green-50 p-3 text-[15px] font-semibold text-green-900 ring-1 ring-green-200">{reg.approvedName}</p>
        ) : (
          <div className="grid gap-4">
            <TextField
              label="First choice"
              required
              value={form.proposedName1}
              onChange={set("proposedName1")}
              error={errs.proposedName1}
              hint={suffixWarn(form.proposedName1) || `Example: Acme Agro ${suffix}`}
              maxLength={200}
              disabled={readOnly}
              autoComplete="off"
            />
            <TextArea
              label="What does the first name mean?"
              required
              value={form.nameSignificance1}
              onChange={set("nameSignificance1")}
              error={errs.nameSignificance1}
              hint="One or two lines. E.g. 'Acme' is the founders' family name; 'Agro' because we trade farm produce."
              maxLength={2000}
              rows={3}
              disabled={readOnly}
            />
            <TextField
              label="Second choice"
              required
              value={form.proposedName2}
              onChange={set("proposedName2")}
              error={errs.proposedName2}
              hint={suffixWarn(form.proposedName2) || "Used if the first name is not available."}
              maxLength={200}
              disabled={readOnly}
              autoComplete="off"
            />
            <TextArea
              label="What does the second name mean?"
              required
              value={form.nameSignificance2}
              onChange={set("nameSignificance2")}
              error={errs.nameSignificance2}
              maxLength={2000}
              rows={3}
              disabled={readOnly}
            />
          </div>
        )}
      </Card>

      {!nameOnly && (
        <Card title="About the business" subtitle="In your own words. Our team turns this into the formal business objects for the MCA forms.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <TextArea
                label="What will the company do?"
                required
                value={form.businessDescription}
                onChange={set("businessDescription")}
                error={errs.businessDescription}
                hint="Products or services, who you sell to, and where."
                maxLength={5000}
                rows={5}
                disabled={readOnly}
              />
            </div>
            <TextField
              label="Company e-mail"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={form.companyEmail}
              onChange={set("companyEmail")}
              error={errs.companyEmail}
              hint="Official e-mail for the company. MCA sends updates here."
              maxLength={150}
              disabled={readOnly}
            />
            <TextField
              label="Company mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={form.companyPhone}
              onChange={(v) => set("companyPhone")(v.replace(/\D/g, "").slice(0, 10))}
              error={errs.companyPhone}
              hint="10 digits, without +91."
              disabled={readOnly}
            />
          </div>
        </Card>
      )}

      {!readOnly && !(nameLocked && nameOnly) && (
        <div className="rounded-2xl bg-white px-4 pb-4 shadow-sm ring-1 ring-black/5 sm:px-5">
          <SaveBar saving={saving} error={error} savedAt={savedAt} dirty={dirty} disabled={!dirty} />
        </div>
      )}
    </form>
  );
}

// ── Registered office ────────────────────────────────────────────────────────

export function OfficeSection() {
  const { client, ctx, patchCtx, readOnly, reload } = useRegistration();
  const office = ctx.office;
  const initial = {
    ...addressFrom(office),
    ownershipType: office?.ownershipType || "",
    ownerName: office?.ownerName || "",
  };
  const { form, setForm, set, changed, dirty, commit } = useDirtyForm("office", initial);

  const onSaved = useCallback(
    (data) => {
      const o = data?.office || null;
      patchCtx((prev) => ({ ...prev, office: o }));
      commit({ ...addressFrom(o), ownershipType: o?.ownershipType || "", ownerName: o?.ownerName || "" });
    },
    [patchCtx, commit],
  );
  const { save, saving, error, fieldErrors, conflict, setConflict, savedAt, setError } = useSectionSave("office", client.saveOffice, onSaved);
  // Client-side errors, shown until the next submit.
  const [localErrors, setLocalErrors] = useState({});
  const errs = { ...fieldErrors, ...localErrors };

  const addr = { line1: form.line1, line2: form.line2, city: form.city, district: form.district, stateCode: form.stateCode, pinCode: form.pinCode };
  const notOwned = form.ownershipType && form.ownershipType !== "owned";

  const submit = (e) => {
    e.preventDefault();
    if (!dirty) return;
    const local = addressErrors(addr);
    if (!form.ownershipType) local.ownershipType = "Tell us who owns the premises.";
    if (Object.keys(local).length) {
      setLocalErrors(local);
      setError("Please correct the highlighted fields.");
      return;
    }
    setLocalErrors({});
    const full = { ...addressPayload(addr), ownershipType: form.ownershipType, ownerName: clean(form.ownerName) };
    const body = {};
    changed.forEach((k) => (body[k] = full[k] !== undefined ? full[k] : clean(form[k])));
    save(body);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {conflict && <ConflictNotice onReload={reload} onDismiss={() => setConflict(false)} />}
      <Card
        title="Registered office"
        subtitle="The address where the company will receive official letters. It can be a home or a rented place."
      >
        <AddressFields
          value={addr}
          onChange={(a) => setForm((f) => ({ ...f, ...a }))}
          errors={errs}
          disabled={readOnly}
          idPrefix="office"
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Who owns the premises?"
            required
            value={form.ownershipType}
            onChange={set("ownershipType")}
            options={OWNERSHIP_OPTIONS}
            error={errs.ownershipType}
            disabled={readOnly}
          />
          {notOwned && (
            <TextField
              label="Owner's name"
              value={form.ownerName}
              onChange={set("ownerName")}
              error={errs.ownerName}
              hint="As on the electricity bill."
              maxLength={150}
              disabled={readOnly}
            />
          )}
        </div>
        {form.ownershipType && (
          <Notice tone="info" className="mt-4">
            {form.ownershipType === "owned"
              ? "Please upload a recent electricity or utility bill for this address in Documents."
              : form.ownershipType === "rented"
                ? "Please upload a recent electricity bill, the rent agreement and an NOC signed by the owner in Documents."
                : "Please upload a recent electricity bill and an NOC signed by the owner in Documents."}
          </Notice>
        )}
        {!readOnly && <SaveBar saving={saving} error={error} savedAt={savedAt} dirty={dirty} disabled={!dirty} />}
      </Card>
    </form>
  );
}

// ── Capital & shares ─────────────────────────────────────────────────────────

export function CapitalSection() {
  const { client, ctx, patchCtx, readOnly, reload, goTo } = useRegistration();
  const isLlp = ctx.entityType === "LLP";
  const cap = ctx.capital || {};
  const holders = ctx.persons.filter((p) => (isLlp ? p.roles?.isDesignatedPartner : p.roles?.isSubscriber));

  const holding = Object.fromEntries(
    holders.map((p) => [String(p.personId), String((isLlp ? p.contributionAmount : p.sharesSubscribed) ?? "")]),
  );
  const { form, setForm, set, changed, dirty, commit } = useDirtyForm("capital", {
    authorisedCapital: cap.authorisedCapital != null ? String(cap.authorisedCapital) : "",
    paidUpCapital: cap.paidUpCapital != null ? String(cap.paidUpCapital) : "",
    faceValue: cap.faceValue != null ? String(cap.faceValue) : "10",
    llpContribution: cap.llpContribution != null ? String(cap.llpContribution) : "",
    holding,
  });

  const onSaved = useCallback(
    (data) => {
      const c = data?.capital || null;
      const persons = Array.isArray(data?.persons) ? data.persons : null;
      patchCtx((prev) => ({
        ...prev,
        capital: c,
        persons: persons
          ? prev.persons.map((p) => persons.find((q) => String(q.personId) === String(p.personId)) || p)
          : prev.persons,
      }));
      const list = persons || ctx.persons;
      commit({
        authorisedCapital: c?.authorisedCapital != null ? String(c.authorisedCapital) : "",
        paidUpCapital: c?.paidUpCapital != null ? String(c.paidUpCapital) : "",
        faceValue: c?.faceValue != null ? String(c.faceValue) : "10",
        llpContribution: c?.llpContribution != null ? String(c.llpContribution) : "",
        holding: Object.fromEntries(
          holders.map((p) => {
            const q = list.find((x) => String(x.personId) === String(p.personId)) || p;
            return [String(p.personId), String((isLlp ? q.contributionAmount : q.sharesSubscribed) ?? "")];
          }),
        ),
      });
    },
    [patchCtx, commit, ctx.persons, holders, isLlp],
  );
  const { save, saving, error, fieldErrors, conflict, setConflict, savedAt, setError } = useSectionSave("capital", client.saveCapital, onSaved);

  const auth = numOrNull(form.authorisedCapital);
  const paid = numOrNull(form.paidUpCapital);
  const face = numOrNull(form.faceValue);
  const totalShares = holders.reduce((n, p) => n + (numOrNull(form.holding[String(p.personId)]) || 0), 0);
  const totalContribution = holders.reduce((n, p) => n + (numOrNull(form.holding[String(p.personId)]) || 0), 0);
  const llpTotal = numOrNull(form.llpContribution);

  const errs = { ...fieldErrors };
  if (!isLlp) {
    if (auth != null && paid != null && paid > auth) errs.paidUpCapital = "Paid-up capital can't be more than authorised capital.";
    if (face != null && face <= 0) errs.faceValue = "Enter the value of one share (usually ₹10).";
  }
  const matchMsg = isLlp
    ? llpTotal != null && totalContribution !== llpTotal
      ? `Partners' contributions add up to ${formatRupees(totalContribution)}, but the total contribution is ${formatRupees(llpTotal)}.`
      : ""
    : paid != null && face
      ? totalShares * face !== paid
        ? `${totalShares.toLocaleString("en-IN")} shares × ${formatRupees(face)} = ${formatRupees(totalShares * face)}, but paid-up capital is ${formatRupees(paid)}.`
        : ""
      : "";

  const submit = (e) => {
    e.preventDefault();
    if (!dirty) return;
    if (errs.paidUpCapital || errs.faceValue) {
      setError("Please correct the highlighted fields.");
      return;
    }
    const body = {};
    changed.forEach((k) => {
      if (k === "holding") {
        body.shareholding = holders
          .filter((p) => form.holding[String(p.personId)] !== holding[String(p.personId)])
          .map((p) =>
            isLlp
              ? { personId: p.personId, contributionAmount: numOrNull(form.holding[String(p.personId)]) ?? 0 }
              : { personId: p.personId, sharesSubscribed: Math.trunc(numOrNull(form.holding[String(p.personId)]) ?? 0) },
          );
      } else {
        body[k] = numOrNull(form[k]);
      }
    });
    save(body);
  };

  const money = (key, label, hint) => (
    <TextField
      label={label}
      value={form[key]}
      onChange={(v) => set(key)(v.replace(/[^0-9.]/g, ""))}
      error={errs[key]}
      hint={hint || (numOrNull(form[key]) != null ? formatRupees(numOrNull(form[key])) : undefined)}
      inputMode="decimal"
      disabled={readOnly}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {conflict && <ConflictNotice onReload={reload} onDismiss={() => setConflict(false)} />}
      <Card
        title={isLlp ? "Partners' contribution" : "Share capital"}
        subtitle={
          isLlp
            ? "The total money the partners bring into the LLP, and each partner's part."
            : "Most small companies start with ₹1,00,000 authorised and paid-up capital, in shares of ₹10. Ask us if unsure."
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {isLlp ? (
            money("llpContribution", "Total contribution (₹)")
          ) : (
            <>
              {money("authorisedCapital", "Authorised capital (₹)")}
              {money("paidUpCapital", "Paid-up capital (₹)")}
              {money("faceValue", "Value of one share (₹)", "Usually ₹10.")}
            </>
          )}
        </div>

        <h3 className="mb-2 mt-6 text-[15px] font-semibold text-gray-900">{isLlp ? "Each partner's contribution" : "Shares held by each shareholder"}</h3>
        {holders.length === 0 ? (
          <Notice tone="info">
            {isLlp
              ? "No designated partners yet. Add them in People first."
              : "No shareholders yet. In People, tick “Shareholder” for each person who will hold shares."}{" "}
            <button type="button" className={btnLink} onClick={() => goTo("people")}>
              Go to People
            </button>
          </Notice>
        ) : (
          <div className="overflow-hidden rounded-xl ring-1 ring-gray-200">
            <table className="w-full text-[14px]">
              <caption className="sr-only">{isLlp ? "Contribution per partner" : "Shares per shareholder"}</caption>
              <thead className="bg-gray-50 text-left text-[12px] uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Name
                  </th>
                  <th scope="col" className="w-40 px-3 py-2 text-right font-semibold">
                    {isLlp ? "Amount (₹)" : "Shares"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {holders.map((p) => {
                  const k = String(p.personId);
                  const inputId = `creg-hold-${k}`;
                  return (
                    <tr key={k}>
                      <th scope="row" className="px-3 py-2 text-left font-medium text-gray-900">
                        <label htmlFor={inputId}>{personName(p)}</label>
                        {!isLlp && face ? (
                          <span className="block text-[12px] font-normal text-gray-500">
                            {formatRupees((numOrNull(form.holding[k]) || 0) * face)}
                          </span>
                        ) : null}
                      </th>
                      <td className="px-3 py-2">
                        <input
                          id={inputId}
                          inputMode={isLlp ? "decimal" : "numeric"}
                          value={form.holding[k] ?? ""}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              holding: { ...f.holding, [k]: e.target.value.replace(isLlp ? /[^0-9.]/g : /\D/g, "") },
                            }))
                          }
                          disabled={readOnly}
                          className={`${inputCls(false)} text-right`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-gray-50 font-semibold">
                <tr>
                  <th scope="row" className="px-3 py-2 text-left">
                    Total
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {isLlp ? formatRupees(totalContribution) : totalShares.toLocaleString("en-IN")}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {matchMsg && (
          <Notice tone="warning" className="mt-3">
            {matchMsg} These must match before we can file.
          </Notice>
        )}
        {!readOnly && <SaveBar saving={saving} error={error} savedAt={savedAt} dirty={dirty} disabled={!dirty} />}
      </Card>
    </form>
  );
}
