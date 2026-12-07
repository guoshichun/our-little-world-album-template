"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveAnniversary } from "./actions";
import { ANNIVERSARY_KINDS, type AnniversaryValues } from "./validation";
import { INITIAL_FORM_STATE } from "@/features/shared/forms";
import { FieldError, FormFeedback } from "@/features/shared/form-feedback";

export function AnniversaryForm({ initial }: { initial: AnniversaryValues }) {
  const [state, action, pending] = useActionState(saveAnniversary, INITIAL_FORM_STATE);
  const value = (name: keyof AnniversaryValues) => state.values?.[name] ?? initial[name];
  const fieldProps = (name: string) => ({ "aria-invalid": !!state.errors?.[name], "aria-describedby": state.errors?.[name] ? `${name}-error` : undefined });
  return <form action={action} className="editor-form">
    <fieldset disabled={pending}>
      <input type="hidden" name="id" value={value("id")}/><input type="hidden" name="revision" value={value("revision")}/>
      <div className="field"><label htmlFor="title">这一天的名字</label><input id="title" name="title" required maxLength={200} placeholder="例如：第一次见面的日子" defaultValue={value("title")} {...fieldProps("title")}/><FieldError name="title" state={state}/></div>
      <div className="form-grid">
        <div className="field"><label htmlFor="event_date">原始日期</label><input id="event_date" name="event_date" type="date" required min="1900-01-01" max="2100-12-31" defaultValue={value("event_date")} {...fieldProps("event_date")}/><FieldError name="event_date" state={state}/></div>
        <div className="field"><label htmlFor="kind">分类</label><select id="kind" name="kind" defaultValue={value("kind")} {...fieldProps("kind")}>{Object.entries(ANNIVERSARY_KINDS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}</select><FieldError name="kind" state={state}/></div>
      </div>
      <div className="field"><label htmlFor="repeat_rule">重复方式</label><select id="repeat_rule" name="repeat_rule" defaultValue={value("repeat_rule")} {...fieldProps("repeat_rule")}><option value="yearly">每年纪念</option><option value="none">仅这一次</option></select><span className="field-hint">2 月 29 日的年度纪念日，在平年按 2 月 28 日计算。</span><FieldError name="repeat_rule" state={state}/></div>
      <div className="field"><label htmlFor="note">想记住的话 <span className="optional-label">选填</span></label><textarea id="note" name="note" rows={4} maxLength={4000} defaultValue={value("note")} {...fieldProps("note")}/><FieldError name="note" state={state}/></div>
      <FormFeedback state={state} reveal/>
      <div className="form-footer"><Link href="/anniversaries" className="text-link">返回纪念日</Link><button className="action-button" type="submit">{pending ? "正在保存…" : initial.id ? "保存修改" : "珍藏这一天"}</button></div>
    </fieldset>
  </form>;
}
