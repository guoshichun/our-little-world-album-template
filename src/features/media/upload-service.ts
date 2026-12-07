import "server-only";
import { randomUUID } from "node:crypto";
import type { PrivateContext } from "@/features/shared/private-data";
import { inspectMedia, InvalidMedia } from "./file-inspection";
import { PRIVATE_BUCKET } from "./constants";

export type UploadResult = { ok: true; id: string } | { ok: false; message: string; uncertain?: boolean };
type UploadFields = { bytes: Buffer; declaredMime: string; albumId: string | null; caption: string; takenOn: string | null };

export async function storeMedia(context: PrivateContext, fields: UploadFields): Promise<UploadResult> {
  const { client, user } = context;
  let inspection: Awaited<ReturnType<typeof inspectMedia>>;
  try { inspection = await inspectMedia(fields.bytes, fields.declaredMime); }
  catch (error) { return { ok: false, message: error instanceof InvalidMedia ? error.message : "无法处理这个文件，请重新导出后上传。" }; }
  if (fields.albumId) {
    const album = await client.from("albums").select("id").eq("id",fields.albumId).eq("user_id",user.id).is("deleted_at",null).maybeSingle();
    if (album.error || !album.data) return { ok: false, message: "相册已不可用，请刷新后重新选择。" };
  }
  const id = randomUUID();
  const originalPath = `${user.id}/${id}/original.${inspection.extension}`;
  const thumbnailPath = inspection.thumbnail ? `${user.id}/${id}/thumbnail.webp` : null;
  const created: string[] = [];
  const bucket = client.storage.from(PRIVATE_BUCKET);
  let databaseAttempted = false;
  async function cleanConfirmedNewObjects() {
    if (created.length) await bucket.remove(created).catch(() => undefined);
  }
  try {
    const original = await bucket.upload(originalPath, fields.bytes, { contentType: inspection.mime, cacheControl: "0", upsert: false });
    if ((original.error as { code?: string } | null)?.code === "DEMO") return { ok: false, message: "本地演示不会保存。这些内容是虚构的，也没有连接数据库。" };
    if (original.error) return { ok:false, message:"文件尚未确认上传成功，请刷新核对后重新选择。", uncertain:true };
    created.push(originalPath);
    if (inspection.thumbnail && thumbnailPath) {
      const thumbnail = await bucket.upload(thumbnailPath, inspection.thumbnail, { contentType:"image/webp",cacheControl:"0",upsert:false });
      if (thumbnail.error) { await cleanConfirmedNewObjects(); return {ok:false,message:"缩略图未能保存，这次上传未完成，请重新选择文件。",uncertain:true}; }
      created.push(thumbnailPath);
    }
    databaseAttempted = true;
    const result = await client.from("media").insert({
      id, user_id:user.id, album_id:fields.albumId, storage_path:originalPath, thumbnail_path:thumbnailPath,
      mime_type:inspection.mime, byte_size:fields.bytes.length, width:inspection.width, height:inspection.height,
      duration_ms:null, caption:fields.caption, taken_on:fields.takenOn,
    }).select("id").single();
    if (!result.error && result.data) return {ok:true,id:result.data.id};
    // An explicit PostgreSQL/PostgREST rejection rolls the INSERT back. A lost
    // response is ambiguous: keep objects rather than deleting a possibly saved row's files.
    if (result.error?.code && /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(result.error.code)) {
      await cleanConfirmedNewObjects();
      return {ok:false,message:"文件资料未能保存，这次上传未完成，请稍后重试。"};
    }
    const check = await client.from("media").select("id").eq("user_id",user.id).eq("id",id).is("deleted_at",null).maybeSingle();
    if (!check.error && check.data) return {ok:true,id:check.data.id};
    return {ok:false,message:"连接中断，上传结果待确认。请先刷新相册核对，再决定是否重试。",uncertain:true};
  } catch {
    if (!databaseAttempted) await cleanConfirmedNewObjects();
    return {ok:false,message:"连接中断，上传结果待确认。请先刷新相册核对。",uncertain:true};
  }
}
