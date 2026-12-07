import { parseCalendarDate } from "@/lib/dates";
import { textField, validUuid, validRevision } from "@/features/shared/forms";
export type MemoryValues = { id: string; revision: string; title: string; description: string; happened_on: string; media_ids: string };
export function validateMemory(form: FormData) {
  const values = { id: textField(form,"id"), revision: textField(form,"revision"), title: textField(form,"title"), description: textField(form,"description"), happened_on: textField(form,"happened_on"), media_ids: form.getAll("media_ids").filter((id): id is string => typeof id === "string").join(",") };
  const ids = values.media_ids ? values.media_ids.split(",") : [];
  const errors: Record<string,string> = {};
  if (!values.title || values.title.length > 200) errors.title = "请输入 1–200 个字的回忆标题。";
  if (values.description.length > 20000) errors.description = "回忆正文最多 20000 个字。";
  if (!parseCalendarDate(values.happened_on)) errors.happened_on = "请选择有效的发生日期。";
  if (values.id && (!validUuid(values.id) || !validRevision(values.revision))) errors.id = "记录状态已失效，请刷新后重试。";
  if (ids.length > 12 || new Set(ids).size !== ids.length || ids.some(id => !validUuid(id))) errors.media_ids = "最多关联 12 份不重复的照片或视频。";
  return { values, ids, errors, valid: Object.keys(errors).length === 0 };
}
