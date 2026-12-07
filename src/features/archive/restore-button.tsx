"use client";
import { useActionState, useRef } from "react";
import { INITIAL_FORM_STATE } from "@/features/shared/forms";
import { FormFeedback } from "@/features/shared/form-feedback";
import type { BrowseRow } from "./model";
import { restoreContent } from "./actions";
import { submitForm } from "@/features/shared/submit-form";
import type { FormState } from "@/features/shared/forms";

export function RestoreButton({ row }: { row: BrowseRow }) {
  const submitted = useRef(false);
  async function submit(previous: FormState, form: FormData) {
    try { return await submitForm(restoreContent, previous, form, () => ({})); }
    finally { submitted.current = false; }
  }
  const [state, action, pending] = useActionState(submit, INITIAL_FORM_STATE);
  if (state.status === "success") return <p role="status" className="field-hint">已恢复，请到原栏目查看。</p>;
  if (!row.restorable) return <p className="field-hint">已过一键恢复期限，资料仍保留</p>;
  return <div><form action={action} onSubmit={event => { if (submitted.current) event.preventDefault(); else submitted.current = true; }}><input type="hidden" name="kind" value={row.kind}/><input type="hidden" name="id" value={row.id}/><input type="hidden" name="revision" value={row.revision}/><button className="text-button" disabled={pending}>{pending ? "正在恢复…" : "恢复这条记录"}</button></form><FormFeedback state={state}/></div>;
}
