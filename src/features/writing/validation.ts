import { parseCalendarDate } from "@/lib/dates";
import { textField, validUuid, validRevision } from "@/features/shared/forms";

export type WritingKind = "letter" | "diary";
export type WritingValues = {
  id: string; revision: string; title: string; body: string; date: string;
  cover_media_id: string; status: string; media_ids: string; tags: string;
};
export const BODY_LIMIT = 20000;
export function validateWriting(form: FormData, kind: WritingKind) {
  const values: WritingValues = {
    id: textField(form,"id"), revision: textField(form,"revision"), title: textField(form,"title"),
    body: typeof form.get("body")==="string" ? String(form.get("body")).replace(/\r\n?/g,"\n") : "",
    date: textField(form,"date"), cover_media_id: textField(form,"cover_media_id"),
    status: textField(form,"status") || "draft",
    media_ids: form.getAll("media_ids").filter((value): value is string=>typeof value==="string").join(","),
    tags: textField(form,"tags"),
  };
  const ids = values.media_ids ? values.media_ids.split(",") : [];
  const tags = Array.from(new Set(values.tags.split(/[,，\n]/).map(value=>value.trim()).filter(Boolean)));
  const errors: Record<string,string> = {};
  if(!values.title || values.title.length>200) errors.title="请输入 1–200 个字的标题。";
  if(values.body.length>BODY_LIMIT) errors.body="正文最多 20000 个字。";
  if(!parseCalendarDate(values.date)) errors.date="请选择有效日期（1900–2100 年）。";
  if(values.id && (!validUuid(values.id)||!validRevision(values.revision))) errors.id="记录状态失效，请刷新后再编辑。";
  if(!values.id && values.revision) errors.id="记录状态失效，请刷新后重试。";
  if(kind==="letter"){
    if(!["draft","published"].includes(values.status)) errors.status="请选择草稿或珍藏。";
    if(values.status==="published" && !values.body.trim()) errors.body="珍藏前，先写下想说的话。";
    if(values.cover_media_id && !validUuid(values.cover_media_id)) errors.cover_media_id="请重新选择封面。";
  } else {
    if(ids.length>12 || new Set(ids).size!==ids.length || ids.some(id=>!validUuid(id))) errors.media_ids="最多选择 12 张不重复的照片。";
    if(tags.length>10 || tags.some(tag=>tag.length>40)) errors.tags="最多 10 个标签，每个不超过 40 个字。";
  }
  return { values, ids, tags, errors, valid:Object.keys(errors).length===0 };
}
