// Client-side checks before a KYC upload. The server re-checks everything (magic bytes,
// 10 MB, rate limit) — this only saves the customer a slow failed upload on mobile data.
import { compressFileForUpload } from "../serviceFormLink/compressFile";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ACCEPT_ATTR = "application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png";

const startsWith = (bytes, sig) => sig.every((b, i) => bytes[i] === b);

/** "pdf" | "jpeg" | "png" | null from the first bytes of the file (the name is not trusted). */
export async function sniffFileType(file) {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) return "pdf"; // %PDF
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  return null;
}

export const formatBytes = (n) => {
  if (!n && n !== 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Validates and prepares a file. Large photos are shrunk first (phones produce 4–8 MB JPEGs),
 * so the 10 MB limit is applied to what is actually sent.
 * Resolves { file } or { error } with a plain-language message.
 */
export async function prepareUpload(file) {
  if (!file) return { error: "Choose a file to upload." };
  let kind;
  try {
    kind = await sniffFileType(file);
  } catch {
    return { error: "We couldn't read this file. Please try another one." };
  }
  if (!kind) return { error: "Please upload a PDF, JPG or PNG file." };
  const ready = kind === "pdf" ? file : await compressFileForUpload(file);
  if (ready.size > MAX_UPLOAD_BYTES) {
    return { error: `This file is ${formatBytes(ready.size)}. The limit is 10 MB — please upload a smaller file.` };
  }
  if (ready.size === 0) return { error: "This file is empty." };
  return { file: ready, kind };
}
