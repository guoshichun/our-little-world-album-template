"use client";

import { useActionState, useState } from "react";
import { removeAnniversary } from "./actions";
import { INITIAL_FORM_STATE } from "@/features/shared/forms";
import { FormFeedback } from "@/features/shared/form-feedback";

export function RemoveAnniversary({ id, revision, title }: { id: string; revision: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(removeAnniversary, INITIAL_FORM_STATE);
  if (!confirming) return <button type="button" className="text-button muted" onClick={() => setConfirming(true)} aria-label={`移除${title}`}>移除</button>;
  return <div className="remove-confirmation">
    <p>移除后，这个纪念日将从列表隐藏。</p><FormFeedback state={state}/>
    <form action={action}>
      <input type="hidden" name="id" value={id}/><input type="hidden" name="revision" value={revision}/>
      <button type="button" className="text-button" onClick={() => setConfirming(false)} disabled={pending}>保留</button>
      <button type="submit" className="text-button danger" disabled={pending}>{pending ? "正在移除…" : "确认移除"}</button>
    </form>
  </div>;
}
