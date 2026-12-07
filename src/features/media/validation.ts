import { parseCalendarDate } from "@/lib/dates";
import { textField, validRevision, validUuid } from "@/features/shared/forms";
import { MAX_FILE_BYTES, SUPPORTED_MIME } from "./constants";

export function validateUploadMetadata(data: FormData) {
  const albumId = textField(data, "album_id");
  const caption = textField(data, "caption");
  const takenOn = textField(data, "taken_on");
  if (albumId && !validUuid(albumId)) return { error: "相册信息不正确，请刷新后重试。" };
  if (caption.length > 4000) return { error: "照片说明最多 4000 个字。" };
  if (takenOn && !parseCalendarDate(takenOn)) return { error: "拍摄日期不正确。" };
  return { error: null, albumId: albumId || null, caption, takenOn: takenOn || null };
}

export function validateBrowserFile(file: Pick<File, "size" | "type">) {
  if (file.size <= 0) return "文件是空的，请重新选择。";
  if (file.size > MAX_FILE_BYTES) return "单个文件不能超过 50 MiB。";
  if (file.type && !Object.hasOwn(SUPPORTED_MIME, file.type)) return "暂不支持这个格式，请选 JPEG、PNG、WebP、GIF、AVIF、MP4、WebM 或 MOV。";
  return null;
}

export function validateMediaEdit(data: FormData) {
  const values = { id: textField(data, "id"), revision: textField(data, "revision"), caption: textField(data, "caption"), taken_on: textField(data, "taken_on"), album_id: textField(data, "album_id") };
  const errors: Record<string, string> = {};
  if (!validUuid(values.id) || !validRevision(values.revision)) errors.id = "记录状态已失效，请刷新后重试。";
  if (values.caption.length > 4000) errors.caption = "说明最多 4000 个字。";
  if (values.taken_on && !parseCalendarDate(values.taken_on)) errors.taken_on = "请选择有效的拍摄日期。";
  if (values.album_id && !validUuid(values.album_id)) errors.album_id = "请选择有效的相册。";
  return { values, errors, valid: Object.keys(errors).length === 0 };
}
