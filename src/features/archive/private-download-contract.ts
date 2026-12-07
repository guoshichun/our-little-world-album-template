export const PRIVATE_DOWNLOAD_PART_BYTES = 4 * 1024 * 1024;
export const PRIVATE_DOWNLOAD_MAX_BYTES = 72 * 1024 * 1024;
export const PRIVATE_DOWNLOAD_TTL_MS = 15 * 60 * 1000;
export const DOWNLOAD_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type DownloadDescriptor = {
  format: "our-little-world-private-download";
  version: 1;
  id: string;
  bytes: number;
  partBytes: number;
  parts: number;
  sha256: string;
  filename: string;
  contentType: string;
  expiresAt: string;
};

export function downloadDescriptor(value: unknown): DownloadDescriptor | null {
  if (!value || typeof value !== "object") return null;
  const d = value as DownloadDescriptor;
  if (d.format !== "our-little-world-private-download" || d.version !== 1 || !DOWNLOAD_UUID.test(d.id)
    || !Number.isSafeInteger(d.bytes) || d.bytes < 1 || d.bytes > PRIVATE_DOWNLOAD_MAX_BYTES
    || d.partBytes !== PRIVATE_DOWNLOAD_PART_BYTES || d.parts !== Math.ceil(d.bytes / d.partBytes)
    || !/^[0-9a-f]{64}$/.test(d.sha256) || !Number.isFinite(Date.parse(d.expiresAt))) return null;
  const zip = /^our-little-world-media-\d{4}-\d{2}-\d{2}\.zip$/.test(d.filename);
  const json = /^our-little-world-(data|manifest)-\d{4}-\d{2}-\d{2}\.json$/.test(d.filename);
  if (!(zip && d.contentType === "application/zip") && !(json && d.contentType === "application/json; charset=utf-8")) return null;
  return { format: d.format, version: d.version, id: d.id, bytes: d.bytes, partBytes: d.partBytes, parts: d.parts, sha256: d.sha256, filename: d.filename, contentType: d.contentType, expiresAt: d.expiresAt };
}
