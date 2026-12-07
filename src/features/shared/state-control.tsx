"use client";
import { useActionState,useState } from "react";
import { INITIAL_FORM_STATE,type FormState } from "./forms";
import { FormFeedback } from "./form-feedback";

export function StateControl({id,revision,deleted,action,label="记录",description="移除后可在已移除列表中恢复。"}:{id:string;revision:string;deleted:boolean;action:(state:FormState,form:FormData)=>Promise<FormState>;label?:string;description?:string}){
  const [confirm,setConfirm]=useState(false);const [state,formAction,pending]=useActionState(action,INITIAL_FORM_STATE);
  return <div className="state-control"><FormFeedback state={state}/>{confirm&&<p className="field-hint">{description}</p>}<form action={formAction}><input type="hidden" name="id" value={id}/><input type="hidden" name="revision" value={revision}/><input type="hidden" name="operation" value={deleted?"restore":"trash"}/>{deleted?<button type="submit" className="text-button" disabled={pending}>{pending?"正在恢复…":`恢复${label}`}</button>:confirm?<><button type="button" className="text-button muted" disabled={pending} onClick={()=>setConfirm(false)}>保留</button><button type="submit" className="text-button danger" disabled={pending}>{pending?"正在移除…":"确认移除"}</button></>:<button type="button" className="text-button muted" onClick={()=>setConfirm(true)}>移除{label}</button>}</form></div>;
}
