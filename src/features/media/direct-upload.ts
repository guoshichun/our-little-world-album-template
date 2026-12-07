import "server-only";
import { randomUUID } from "node:crypto";
import type { PrivateContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { MAX_FILE_BYTES, PRIVATE_BUCKET, SUPPORTED_MIME, type SupportedMime } from "./constants";
import { inspectMedia } from "./file-inspection";
import { validateUploadMetadata } from "./validation";

export type DirectUploadFields = { stage: "prepare" | "complete"; id: string; mime: SupportedMime; size: number; albumId: string | null; caption: string; takenOn: string | null };
export function directUploadFields(value: unknown): DirectUploadFields | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (!["prepare", "complete"].includes(String(data.stage)) || typeof data.mime !== "string" || !Object.hasOwn(SUPPORTED_MIME, data.mime) || !Number.isSafeInteger(data.size) || (data.size as number) < 1 || (data.size as number) > MAX_FILE_BYTES) return null;
  if (data.stage === "complete" && (typeof data.id !== "string" || !validUuid(data.id))) return null;
  const form = new FormData();
  for (const key of ["album_id", "caption", "taken_on"]) {
    if (data[key] !== undefined && typeof data[key] !== "string") return null;
    form.set(key, (data[key] as string | undefined) ?? "");
  }
  const metadata = validateUploadMetadata(form);
  if (metadata.error || metadata.albumId === undefined) return null;
  return { stage: data.stage as DirectUploadFields["stage"], id: data.stage === "complete" ? data.id as string : "", mime: data.mime as SupportedMime, size: data.size as number, albumId: metadata.albumId, caption: metadata.caption!, takenOn: metadata.takenOn! };
}

async function availableAlbum(context: PrivateContext, id: string | null) {
  if (!id) return true;
  const result = await context.client.from("albums").select("id").eq("id", id).eq("user_id", context.user.id).is("deleted_at", null).maybeSingle();
  return !result.error && !!result.data;
}

export async function prepareDirectUpload(context: PrivateContext, fields: DirectUploadFields) {
  if (!await availableAlbum(context, fields.albumId)) return null;
  const id = randomUUID();
  const path = `${context.user.id}/${id}/original.${SUPPORTED_MIME[fields.mime]}`;
  // This bearer URL grants only upload to one new object; reading remains behind our authenticated asset API.
  const result = await context.client.storage.from(PRIVATE_BUCKET).createSignedUploadUrl(path, { upsert: false });
  return result.error || !result.data ? null : { id, uploadUrl: result.data.signedUrl };
}

async function readOriginal(context: PrivateContext, path: string, expectedSize: number, signal: AbortSignal) {
  const signed = await context.client.storage.from(PRIVATE_BUCKET).createSignedUrl(path, 60);
  if (signed.error || !signed.data) throw new Error("ORIGINAL_UNAVAILABLE");
  const response = await fetch(signed.data.signedUrl, { cache: "no-store", redirect: "error", signal });
  if (!response.ok || !response.body) throw new Error("ORIGINAL_UNAVAILABLE");
  if (Number(response.headers.get("content-length") ?? "0") > MAX_FILE_BYTES) { await response.body.cancel(); throw new Error("ORIGINAL_TOO_LARGE"); }
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_FILE_BYTES || size > expectedSize) { await reader.cancel(); throw new Error("ORIGINAL_SIZE_MISMATCH"); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  if (size !== expectedSize) throw new Error("ORIGINAL_SIZE_MISMATCH");
  return Buffer.concat(chunks, size);
}

export async function completeDirectUpload(context: PrivateContext, fields: DirectUploadFields, signal: AbortSignal) {
  const { client, user } = context;
  const existing = await client.from("media").select("id,deleted_at").eq("user_id", user.id).eq("id", fields.id).maybeSingle();
  if (existing.error) throw new Error("MEDIA_STATE_UNAVAILABLE");
  if (existing.data) {
    if (existing.data.deleted_at !== null) throw new Error("MEDIA_REMOVED");
    return existing.data.id;
  }
  if (!await availableAlbum(context, fields.albumId)) throw new Error("ALBUM_UNAVAILABLE");
  const originalPath = `${user.id}/${fields.id}/original.${SUPPORTED_MIME[fields.mime]}`;
  const bytes = await readOriginal(context, originalPath, fields.size, signal);
  const inspected = await inspectMedia(bytes, fields.mime);
  const thumbnailPath = inspected.thumbnail ? `${user.id}/${fields.id}/thumbnail.webp` : null;
  if (inspected.thumbnail && thumbnailPath) {
    // Repeated finalization may recreate the same thumbnail; original upload never overwrites.
    const thumbnail = await client.storage.from(PRIVATE_BUCKET).upload(thumbnailPath, inspected.thumbnail, { contentType: "image/webp", cacheControl: "0", upsert: true });
    if (thumbnail.error) throw new Error("THUMBNAIL_UNAVAILABLE");
  }
  const result = await client.from("media").insert({
    id: fields.id, user_id: user.id, album_id: fields.albumId, storage_path: originalPath, thumbnail_path: thumbnailPath,
    mime_type: inspected.mime, byte_size: bytes.length, width: inspected.width, height: inspected.height, duration_ms: null, caption: fields.caption, taken_on: fields.takenOn,
  }).select("id").single();
  if (!result.error && result.data) return result.data.id;
  // A lost reply or concurrent finalization must not delete files another committed row may reference.
  const confirmed = await client.from("media").select("id,deleted_at").eq("user_id", user.id).eq("id", fields.id).maybeSingle();
  if (!confirmed.error && confirmed.data?.deleted_at === null) return confirmed.data.id;
  throw new Error("SAVE_UNCONFIRMED");
}
