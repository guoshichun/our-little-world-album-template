"use client";

import { useActionState } from "react";
import { saveSettings } from "./actions";
import type { SettingsValues } from "./validation";
import { INITIAL_FORM_STATE } from "@/features/shared/forms";
import { FieldError, FormFeedback } from "@/features/shared/form-feedback";

const TIMEZONES = [
  ["Asia/Shanghai", "中国 · 北京时间"], ["Asia/Tokyo", "日本 · 东京"],
  ["Europe/London", "英国 · 伦敦"], ["Europe/Paris", "法国 · 巴黎"],
  ["America/New_York", "美国 · 纽约"], ["America/Los_Angeles", "美国 · 洛杉矶"],
  ["Australia/Sydney", "澳大利亚 · 悉尼"], ["UTC", "世界协调时 UTC"],
];

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const [state, action, pending] = useActionState(saveSettings, INITIAL_FORM_STATE);
  const value = (name: keyof SettingsValues) => state.values?.[name] ?? initial[name];
  const fieldProps = (name: string) => ({ "aria-invalid": !!state.errors?.[name], "aria-describedby": state.errors?.[name] ? `${name}-error` : undefined });
  return <form action={action} className="editor-form">
    <fieldset disabled={pending}>
      <input type="hidden" name="revision" value={value("revision")}/>
      <div className="form-section-heading"><span className="eyebrow">OUR SPACE</span><h2 className="serif">给这个家起个名字</h2><p>保存后，这些内容会出现在首页。</p></div>
      <div className="field"><label htmlFor="title">网站标题</label><input id="title" name="title" required maxLength={100} defaultValue={value("title")} {...fieldProps("title")}/><FieldError name="title" state={state}/></div>
      <div className="field"><label htmlFor="welcome_message">首页欢迎语</label><textarea id="welcome_message" name="welcome_message" rows={3} maxLength={2000} defaultValue={value("welcome_message")} {...fieldProps("welcome_message")}/><FieldError name="welcome_message" state={state}/></div>
      <div className="form-section-heading"><span className="eyebrow">YOU & ME</span><h2 className="serif">关于我们</h2><p>昵称可以留空，等想好再慢慢填写。</p></div>
      <div className="form-grid">
        <div className="field"><label htmlFor="partner_a_name">你的昵称</label><input id="partner_a_name" name="partner_a_name" maxLength={80} autoComplete="off" defaultValue={value("partner_a_name")} {...fieldProps("partner_a_name")}/><FieldError name="partner_a_name" state={state}/></div>
        <div className="field"><label htmlFor="partner_b_name">另一半的昵称</label><input id="partner_b_name" name="partner_b_name" maxLength={80} autoComplete="off" defaultValue={value("partner_b_name")} {...fieldProps("partner_b_name")}/><FieldError name="partner_b_name" state={state}/></div>
        <div className="field"><label htmlFor="relationship_start_date">恋爱开始日期</label><input id="relationship_start_date" name="relationship_start_date" type="date" min="1900-01-01" max="2100-12-31" defaultValue={value("relationship_start_date")} {...fieldProps("relationship_start_date")}/><span className="field-hint">开始当天计为第 1 天，也可以暂时留空。</span><FieldError name="relationship_start_date" state={state}/></div>
        <div className="field"><label htmlFor="timezone">日期显示时区</label><select id="timezone" name="timezone" defaultValue={value("timezone")} {...fieldProps("timezone")}>
          {!TIMEZONES.some(([zone]) => zone === value("timezone")) && <option value={value("timezone")}>{value("timezone")}</option>}
          {TIMEZONES.map(([zone, label]) => <option key={zone} value={zone}>{label}</option>)}
        </select><span className="field-hint">恋爱天数和纪念日倒计时会按此时区计算。</span><FieldError name="timezone" state={state}/></div>
      </div>
      <FormFeedback state={state} reveal/>
      <div className="form-footer"><p className="field-hint">这些资料由共同账号的两个人共享。</p><button className="action-button" type="submit">{pending ? "正在保存…" : "保存我们的资料"}</button></div>
    </fieldset>
  </form>;
}
