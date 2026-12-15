// Company registration (MCA incorporation) — customer portal + director link API.
//
// Built to Bizpole-One-Server docs/superpowers/plans/2026-12-15-company-registration-api-contract.md
// §14 (common rules), §15 (customer portal) and §16 (director link). Every endpoint path used by
// the customer pages lives in this file.
//
//   portal → /api/customer/company-registrations/...   website JWT (Authorization: Bearer)
//   link   → /api/creg-link/...                        headers X-Creg-Link (+ X-Creg-Session)
//
// Both expose the same "client" interface (createPortalClient / createLinkClient) so the section
// pages don't know which one they are talking to.
//
// Security notes
// - Nothing here writes form data, OTPs or ids to storage. PAN / Aadhaar travel only in the body
//   of the save that sets them, and the server never returns them unmasked (§14.3).
// - The link token is never put in a URL path or query (§16.1). It is kept in sessionStorage
//   (this tab only) together with the 60-minute link session, so a refresh after the token has
//   been removed from the address bar still works. Both are cleared on LINK_INVALID / logout.
// - The link transport never sends the customer's website token and never triggers the app-wide
//   "401/403 → sign out" interceptor (a director opening a link on a shared phone must not act
//   as whoever is signed in, nor sign them out).
// - The portal transport signs out only on 401 UNAUTHENTICATED. A 403 / 404 here is a business
//   answer and must not log the customer out.
import axios from "axios";
import { clearSession } from "../utils/authSession";

const BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const PORTAL_BASE = "/api/customer/company-registrations";
const LINK_BASE = "/api/creg-link";

const LINK_TOKEN_KEY = "creg.linkToken";
const LINK_SESSION_KEY = "creg.linkSession";

/** Stable error type for every call. `code` is the server's `code` (VERSION_CONFLICT, LOCKED, …). */
export class CregApiError extends Error {
  constructor({ status = 0, code = "", message = "", data = null } = {}) {
    super(message || "Something went wrong. Please try again.");
    this.name = "CregApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

// Plain-language messages (contract §14.7 "UI behaviour"). The server's own message is used only
// for VALIDATION, which is written for the user.
const CODE_MESSAGES = {
  FEATURE_OFF: "Online company registration isn't available right now. Your Bizpole contact will help you.",
  NOT_FOUND: "We couldn't find this registration.",
  LINK_INVALID: "This link has expired or is no longer valid. Ask Bizpole for a new one.",
  LINK_SESSION_REQUIRED: "For your safety, please verify it's you again.",
  VERSION_CONFLICT: "These details were changed by someone else while you were editing.",
  LOCKED: "These details can't be changed any more because your forms are being prepared. Ask your Bizpole contact if something is wrong.",
  RATE_LIMITED: "Too many attempts. Please wait a little and try again.",
  FILE_TOO_LARGE: "This file is larger than 10 MB. Please upload a smaller file.",
  UNSUPPORTED_TYPE: "Please upload a PDF, JPG or PNG file.",
  NO_CONTACT: "We don't have this contact on record. Try the other option or ask Bizpole to update your details.",
  CONTACT_IN_USE: "Each person needs their own e-mail and mobile. This one is already used by another person.",
  OTP_INVALID: "That code is not correct.",
  OTP_EXPIRED: "This code has expired or was already used. Please ask for a new code.",
  OTP_LOCKED: "Too many wrong attempts. Please ask for a new code.",
  OTP_SEND_FAILED: "We couldn't send the code. Please try the other option.",
  LIMIT_REACHED: "You can't add more people to this registration.",
  STORAGE_NOT_CONFIGURED: "Uploads are not available right now. Please try again later.",
  NOT_MIGRATED: "Online company registration isn't available right now.",
  UNAUTHENTICATED: "Your session has ended. Please sign in again.",
  FORBIDDEN: "You don't have access to this.",
  UNKNOWN_FIELD: "Something went wrong while saving. Please refresh the page and try again.",
  SERVER_ERROR: "Something went wrong on our side. Please try again.",
};

export const messageForError = (err) => {
  if (!err) return "";
  const code = err.code || "";
  if (code === "VALIDATION" && err.message) return err.message;
  if (CODE_MESSAGES[code]) return CODE_MESSAGES[code];
  if (err.status === 0) return "No internet connection. Check your network and try again.";
  return CODE_MESSAGES.SERVER_ERROR;
};

const toError = (e) => {
  if (e instanceof CregApiError) return e;
  const res = e?.response;
  if (!res) return new CregApiError({ status: 0, code: "NETWORK" });
  const body = res.data && typeof res.data === "object" ? res.data : {};
  let code = body.code || "";
  if (!code) {
    if (res.status === 401) code = "UNAUTHENTICATED";
    else if (res.status === 403) code = "FORBIDDEN";
    else if (res.status === 404) code = "NOT_FOUND";
    else if (res.status === 413) code = "FILE_TOO_LARGE";
    else if (res.status === 429) code = "RATE_LIMITED";
    else code = "SERVER_ERROR";
  }
  return new CregApiError({ status: res.status, code, message: body.message || "", data: body.data ?? null });
};

const unwrap = (res) => {
  const body = res?.data;
  if (body && typeof body === "object" && body.success === false) {
    throw new CregApiError({ status: res.status, code: body.code || "", message: body.message || "", data: body.data ?? null });
  }
  return body && typeof body === "object" && "data" in body ? body.data : body;
};

const call = async (http, config) => {
  try {
    return unwrap(await http.request(config));
  } catch (e) {
    throw toError(e);
  }
};

// ── portal transport ─────────────────────────────────────────────────────────

const portalHttp = axios.create({ baseURL: BASE_URL, timeout: 60000 });
portalHttp.interceptors.request.use((config) => {
  // The customer login token (OTP login). Partner/associate tokens are refused by these routes.
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
portalHttp.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error?.response?.status === 401 && localStorage.getItem("token")) {
      clearSession();
      window.location.assign("/");
    }
    return Promise.reject(error);
  },
);

// ── link transport + its tab-scoped storage ─────────────────────────────────

const ss = {
  get(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // private mode / storage off: the flow still works until the tab is refreshed
    }
  },
  remove(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

let memLinkToken = null;
let memSession = null; // { token, expiresAt }

/** Remember the link token for this tab (it has just been removed from the address bar). */
export function rememberLinkToken(token) {
  const t = String(token || "").trim();
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(t)) return false;
  if (memLinkToken && memLinkToken !== t) clearLinkSession();
  memLinkToken = t;
  ss.set(LINK_TOKEN_KEY, t);
  return true;
}

export function getRememberedLinkToken() {
  if (!memLinkToken) memLinkToken = ss.get(LINK_TOKEN_KEY);
  return memLinkToken;
}

function getLinkSession() {
  if (!memSession) {
    try {
      memSession = JSON.parse(ss.get(LINK_SESSION_KEY) || "null");
    } catch {
      memSession = null;
    }
  }
  if (memSession && memSession.expiresAt && Date.parse(memSession.expiresAt) <= Date.now()) {
    clearLinkSession();
  }
  return memSession;
}

function setLinkSession(token, expiresAt) {
  memSession = { token, expiresAt };
  ss.set(LINK_SESSION_KEY, JSON.stringify(memSession));
}

export function clearLinkSession() {
  memSession = null;
  ss.remove(LINK_SESSION_KEY);
}

/** Forget the link entirely (expired / revoked / signed out). */
export function forgetLink() {
  clearLinkSession();
  memLinkToken = null;
  ss.remove(LINK_TOKEN_KEY);
}

export const hasLinkSession = () => Boolean(getLinkSession()?.token);

// No Authorization header, no cookies, no global interceptors.
const linkHttp = axios.create({ baseURL: BASE_URL, timeout: 60000, withCredentials: false });
linkHttp.interceptors.request.use((config) => {
  const token = getRememberedLinkToken();
  if (token) config.headers["X-Creg-Link"] = token;
  const session = getLinkSession();
  if (session?.token) config.headers["X-Creg-Session"] = session.token;
  return config;
});

const linkCall = async (config) => {
  try {
    return await call(linkHttp, config);
  } catch (err) {
    if (err.code === "LINK_SESSION_REQUIRED") clearLinkSession();
    if (err.code === "LINK_INVALID") forgetLink();
    throw err;
  }
};

// ── normalisers ──────────────────────────────────────────────────────────────

const asArray = (v) => (Array.isArray(v) ? v : Array.isArray(v?.rows) ? v.rows : []);

export const normaliseMissing = (m) => ({
  ok: Boolean(m?.ok),
  errors: asArray(m?.errors),
  missingDocs: asArray(m?.missingDocs),
});

/**
 * The workspace context both clients return.
 * `viewer.personId` is set for a link holder: everything they see and edit is that one person.
 */
function buildContext({ mode, registration, persons, office, capital, documents, missing, editable, lockedReason, dataVersion, viewerPersonId }) {
  const reg = registration || {};
  return {
    mode,
    registration: reg,
    registrationId: reg.registrationId ?? null,
    entityType: reg.entityType || "PVT",
    scope: reg.scope || "FULL",
    stage: String(reg.stage || "").toUpperCase(),
    dataVersion: Number(dataVersion ?? reg.dataVersion ?? 0) || 0,
    persons: asArray(persons),
    office: office || null,
    capital: capital || null,
    documents: asArray(documents),
    missing: normaliseMissing(missing),
    editable: editable !== false,
    lockedReason: lockedReason ?? null,
    viewer: {
      personId: viewerPersonId ?? null,
      canEditCompany: mode === "portal",
      canManagePeople: mode === "portal",
    },
  };
}

// ── portal-only calls ────────────────────────────────────────────────────────

/** 200 = on. Any other answer (404 FEATURE_OFF, 401, network) = off (contract §15 / §2). */
export async function getPortalFeatures() {
  try {
    const data = await call(portalHttp, { method: "GET", url: `${PORTAL_BASE}/features` });
    return { enabled: data?.enabled !== false };
  } catch {
    return { enabled: false };
  }
}

/** The signed-in customer's own registrations (max 50, newest first). */
export async function listMyRegistrations() {
  const data = await call(portalHttp, { method: "GET", url: PORTAL_BASE });
  return asArray(data).map((r) => ({
    registrationId: r.registrationId,
    entityType: r.entityType,
    scope: r.scope,
    displayName: r.displayName || r.companyName || "",
    companyName: r.companyName || "",
    orderCode: r.orderCode || "",
    stage: String(r.stage || "").toUpperCase(),
    stageStatus: r.stageStatus || "",
    editable: r.editable !== false,
    updatedAt: r.updatedAt || null,
  }));
}

// ── shared client interface ──────────────────────────────────────────────────

const multipart = (file, fields) => {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") form.append(k, String(v));
  });
  form.append("file", file);
  return form;
};

const uploadCfg = (onProgress) => ({
  timeout: 180000,
  ...(onProgress
    ? {
        onUploadProgress: (e) => {
          if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
        },
      }
    : {}),
});

/** Signed-in order customer, own registration (§15). */
export function createPortalClient(registrationId) {
  const base = `${PORTAL_BASE}/${encodeURIComponent(String(registrationId))}`;
  const req = (method, path, data, extra = {}) => call(portalHttp, { method, url: `${base}${path}`, data, ...extra });
  const pid = (personId) => `/persons/${encodeURIComponent(String(personId))}`;
  return {
    mode: "portal",
    async getContext() {
      const d = (await req("GET", "")) || {};
      return buildContext({ mode: "portal", ...d });
    },
    saveCompany: (body) => req("PUT", "/company", body),
    saveOffice: (body) => req("PUT", "/office", body),
    saveCapital: (body) => req("PUT", "/capital", body),
    addPerson: (body) => req("POST", "/persons", body),
    savePerson: (personId, body) => req("PATCH", pid(personId), body),
    removePerson: (personId, expectedDataVersion) => req("DELETE", pid(personId), { expectedDataVersion }),
    sendContactOtp: (personId, channel) => req("POST", `${pid(personId)}/contact-otp`, { channel }),
    verifyContact: (personId, channel, otp) => req("POST", `${pid(personId)}/contact-verify`, { channel, otp }),
    uploadDocument: ({ file, docType, personId, docDate }, onProgress) =>
      req("POST", "/documents", multipart(file, { docType, personId, docDate }), uploadCfg(onProgress)),
    getDocumentUrl: (documentId) => req("GET", `/documents/${encodeURIComponent(String(documentId))}/url`),
  };
}

/**
 * Director / subscriber / partner through a link (§16). Call rememberLinkToken(token) first.
 * Before the session: getLinkInfo, sendLinkOtp, verifyLinkOtp. After it: the shared interface,
 * always bound to the link's own person (personId arguments are ignored).
 */
export function createLinkClient() {
  const req = (method, path, data, extra = {}) => linkCall({ method, url: `${LINK_BASE}${path}`, data, ...extra });
  return {
    mode: "link",
    hasSession: hasLinkSession,
    /** → { state, expiresAt, person:{firstName}, companyDisplayName, channels:[{channel, sentTo}] } */
    getLinkInfo: () => req("GET", ""),
    sendLinkOtp: (channel) => req("POST", "/otp", { channel }),
    async verifyLinkOtp(channel, otp) {
      const d = await req("POST", "/verify", { channel, otp });
      if (!d?.sessionToken) throw new CregApiError({ status: 200, code: "SERVER_ERROR" });
      const expiresAt = d.expiresAt || new Date(Date.now() + (Number(d.expiresInSeconds) || 3600) * 1000).toISOString();
      setLinkSession(d.sessionToken, expiresAt);
      return d;
    },
    async getContext() {
      const d = (await req("GET", "/me")) || {};
      const person = d.person || null;
      return buildContext({
        mode: "link",
        registration: d.registration,
        persons: person ? [person] : [],
        office: null,
        capital: null,
        documents: d.documents,
        missing: d.missing,
        editable: d.editable,
        lockedReason: d.lockedReason,
        dataVersion: d.dataVersion,
        viewerPersonId: person?.personId ?? null,
      });
    },
    savePerson: (_personId, body) => req("PATCH", "/person", body),
    sendContactOtp: (_personId, channel) => req("POST", "/contact-otp", { channel }),
    verifyContact: (_personId, channel, otp) => req("POST", "/contact-verify", { channel, otp }),
    uploadDocument: ({ file, docType, docDate }, onProgress) =>
      req("POST", "/documents", multipart(file, { docType, docDate }), uploadCfg(onProgress)),
    getDocumentUrl: (documentId) => req("GET", `/documents/${encodeURIComponent(String(documentId))}/url`),
    async logout() {
      try {
        await req("POST", "/logout", {});
      } finally {
        forgetLink();
      }
    },
  };
}

/**
 * Open a short-lived (60 s) document URL in a new tab without a popup block: the tab is opened
 * synchronously in the click, then pointed at the URL once it arrives.
 */
export async function openDocument(client, documentId) {
  const win = window.open("", "_blank");
  try {
    const d = await client.getDocumentUrl(documentId);
    const url = String(d?.url || "");
    if (!/^https:\/\//i.test(url)) throw new CregApiError({ status: 200, code: "SERVER_ERROR" });
    if (win) {
      win.opener = null;
      win.location.replace(url);
    } else {
      window.location.assign(url);
    }
  } catch (err) {
    if (win) win.close();
    throw err;
  }
}
