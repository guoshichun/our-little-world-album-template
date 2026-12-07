import { parseCalendarDate } from "@/lib/dates";
import { textField, validRevision, validUuid } from "@/features/shared/forms";
import type { Anniversary } from "@/types/database";

export const ANNIVERSARY_KINDS = { relationship: "相恋纪念", birthday: "生日", wedding: "婚礼纪念", custom: "特别的日子" };
export type AnniversaryValues = {
  id: string; revision: string; title: string; event_date: string;
  repeat_rule: Anniversary["repeat_rule"]; kind: Anniversary["kind"]; note: string;
};
export const EMPTY_ANNIVERSARY: AnniversaryValues = {
  id: "", revision: "", title: "", event_date: "", repeat_rule: "yearly", kind: "custom", note: "",
};

export function validateAnniversary(data: FormData) {
  const raw = Object.fromEntries(Object.keys(EMPTY_ANNIVERSARY).map(name => [name, textField(data, name)]));
  const errors: Record<string, string> = {};
  if (!raw.title || raw.title.length > 200) errors.title = "请输入 1–200 个字的纪念日名称。";
  if (!parseCalendarDate(raw.event_date)) errors.event_date = "请选择 1900–2100 年间的真实日期。";
  if (!["none", "yearly"].includes(raw.repeat_rule)) errors.repeat_rule = "请选择有效的重复方式。";
  if (!Object.hasOwn(ANNIVERSARY_KINDS, raw.kind)) errors.kind = "请选择有效的纪念日分类。";
  if (raw.note.length > 4000) errors.note = "备注最多 4000 个字。";
  if (raw.id && (!validUuid(raw.id) || !validRevision(raw.revision))) errors.id = "记录状态已失效，请刷新后重试。";
  const values = raw as AnniversaryValues;
  return { values, errors, valid: Object.keys(errors).length === 0 };
}
