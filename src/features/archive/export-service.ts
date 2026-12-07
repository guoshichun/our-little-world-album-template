import "server-only";
import { createHash } from "node:crypto";
import type { PrivateContext } from "@/features/shared/private-data";
import { validateDataArchive, mediaManifest, type DataArchive } from "./export-model";
import { storeZip, type ZipEntry } from "./zip";
import { platformFetch } from "../../../netlify/lib/platform-fetch";

export async function loadDataArchive(context: PrivateContext, signal: AbortSignal): Promise<DataArchive> {
  const result = await context.client.rpc("export_private").abortSignal(signal);
  if (result.error?.code === "DEMO") throw new Error("DEMO");
  if (result.error || !result.data) throw new Error(result.error?.code === "PT413" ? "ARCHIVE_TOO_LARGE" : ["PGRST202", "42883"].includes(result.error?.code ?? "") ? "MIGRATION_REQUIRED" : "EXPORT_UNAVAILABLE");
  return validateDataArchive(result.data, context.user.id);
}
export function archiveDocument(archive: DataArchive) {
  return { ...archive, media_manifest: mediaManifest(archive), note: "资料与媒体路径清单；图片视频文件需配合媒体备份 ZIP 保存。包含已移除记录，不包含 Auth、授权名单、密钥或临时签名链接。" };
}
async function untilAborted<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) throw new Error("EXPORT_UNAVAILABLE");
  let abort: () => void = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    abort = () => reject(new Error("EXPORT_UNAVAILABLE"));
    signal.addEventListener("abort", abort, { once: true });
  });
  try { return await Promise.race([operation, interrupted]); }
  finally { signal.removeEventListener("abort", abort); }
}
async function boundedBytes(response: Response, limit: number): Promise<Uint8Array> {
  if (!response.ok || !response.body) throw new Error("MEDIA_UNAVAILABLE");
  if (Number(response.headers.get("content-length")) > limit) { await response.body.cancel(); throw new Error("ARCHIVE_TOO_LARGE"); }
  const reader = response.body.getReader(), parts: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const part = await reader.read(); if (part.done) break;
      length += part.value.byteLength;
      if (length > limit) { await reader.cancel(); throw new Error("ARCHIVE_TOO_LARGE"); }
      parts.push(part.value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(parts, length);
}
export async function mediaBackup(context: PrivateContext, archive: DataArchive, signal: AbortSignal): Promise<Buffer> {
  const manifest = mediaManifest(archive), limit = 64 * 1024 * 1024;
  if (manifest.files.length > 128 || manifest.files.reduce((sum, file) => sum + (file.expected_bytes ?? 0), 0) > limit) throw new Error("ARCHIVE_TOO_LARGE");
  const entries: ZipEntry[] = [
    { name: "data.json", bytes: Buffer.from(JSON.stringify(archiveDocument(archive))) },
    { name: "media-manifest.json", bytes: Buffer.from(JSON.stringify(manifest)) },
  ];
  let total = entries.reduce((sum, entry) => sum + entry.bytes.byteLength, 0);
  const stop = new AbortController(), transferSignal = AbortSignal.any([signal, stop.signal]);
  const files: ZipEntry[] = new Array(manifest.files.length);
  let next = 0;
  let firstError: unknown;
  const workers = await Promise.allSettled(Array.from({ length: Math.min(4, manifest.files.length) }, async () => {
    try {
      for (;;) {
        const index = next++;
        if (index >= manifest.files.length) return;
        if (transferSignal.aborted) throw new Error("EXPORT_UNAVAILABLE");
        const file = manifest.files[index];
        const signed = await untilAborted(context.client.storage.from("private-media").createSignedUrl(file.path, 60), transferSignal);
        if (signed.error || !signed.data) throw new Error("MEDIA_UNAVAILABLE");
        const response = await platformFetch(signed.data.signedUrl, { redirect: "error", signal: transferSignal, referrerPolicy: "no-referrer" });
        const bytes = await boundedBytes(response, Math.min(52428800, limit - total));
        if (!bytes.length || (file.expected_bytes !== null && bytes.length !== file.expected_bytes)) throw new Error("MEDIA_UNAVAILABLE");
        if (total + bytes.length > limit) throw new Error("ARCHIVE_TOO_LARGE");
        total += bytes.length;
        files[index] = { name: "storage/private-media/" + file.path, bytes };
      }
    } catch (error) { if (!stop.signal.aborted) firstError = error; stop.abort(); throw error; }
  }));
  const failed = workers.find((result): result is PromiseRejectedResult => result.status === "rejected");
  if (failed) throw firstError ?? failed.reason;
  entries.push(...files);
  const checksums = Object.fromEntries(entries.map(entry => [entry.name, { bytes: entry.bytes.byteLength, sha256: createHash("sha256").update(entry.bytes).digest("hex") }]));
  entries.push({ name: "checksums.json", bytes: Buffer.from(JSON.stringify({ algorithm: "sha256", files: checksums })) });
  return storeZip(entries);
}
