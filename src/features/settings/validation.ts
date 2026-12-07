import { isValidTimezone, parseCalendarDate, todayInTimezone } from "@/lib/dates";
import { textField, validRevision } from "@/features/shared/forms";

export type SettingsValues = {
  title: string; welcome_message: string; partner_a_name: string; partner_b_name: string;
  relationship_start_date: string; timezone: string; revision: string;
};

export const DEFAULT_SETTINGS: SettingsValues = {
  title: "我们的小小世界", welcome_message: "每一段值得珍藏的日子，都从这里开始。",
  partner_a_name: "", partner_b_name: "", relationship_start_date: "", timezone: "Asia/Shanghai", revision: "",
};

export function validateSettings(data: FormData, now = new Date()) {
  const values = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map(name => [name, textField(data, name)])) as SettingsValues;
  const errors: Record<string, string> = {};
  if (!values.title || values.title.length > 100) errors.title = "请输入 1–100 个字的网站标题。";
  if (values.welcome_message.length > 2000) errors.welcome_message = "欢迎语最多 2000 个字。";
  for (const field of ["partner_a_name", "partner_b_name"] as const) {
    if (values[field].length > 80) errors[field] = "昵称最多 80 个字。";
  }
  if (!isValidTimezone(values.timezone)) errors.timezone = "请选择有效的显示时区。";
  if (values.relationship_start_date && (!parseCalendarDate(values.relationship_start_date)
    || values.relationship_start_date > todayInTimezone(values.timezone, now))) {
    errors.relationship_start_date = "请选择 1900–2100 年间、不晚于今天的真实日期。";
  }
  if (values.revision && !validRevision(values.revision)) errors.revision = "页面状态已失效，请刷新后重试。";
  return { values, errors, valid: Object.keys(errors).length === 0 };
}
