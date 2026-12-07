"use client";
import Link from "next/link";
import { useActionState,useRef,useState } from "react";
import { saveMemory } from "./actions";
import { submitMemoryDraft } from "./submit-memory";
import type { MemoryValues } from "./validation";
import { INITIAL_FORM_STATE,validUuid,type FormState } from "@/features/shared/forms";
import { FormFeedback,FieldError } from "@/features/shared/form-feedback";
import { PrivateImage } from "@/features/media/private-image";

export type PickableMedia={id:string;caption:string;mime_type:string};
export function MemoryForm({initial,initialChoices,selectedIds,nextCursor}:{initial:MemoryValues;initialChoices:PickableMedia[];selectedIds:string[];nextCursor:string|null}){
  const submitting=useRef(false);
  const [state,action,pending]=useActionState(async(previous:FormState,form:FormData)=>{
    try{return await submitMemoryDraft(saveMemory,previous,form);}
    finally{submitting.current=false;}
  },INITIAL_FORM_STATE);
  const [choices,setChoices]=useState(initialChoices),[selected,setSelected]=useState(new Set(selectedIds)),[cursor,setCursor]=useState(nextCursor),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState("");
  const value=(name:keyof MemoryValues)=>state.values?.[name]??initial[name];
  // React also resets native controls after an action returns a conflict.
  // Keep the draft and attachment choices until a successful save redirects.
  async function more(){if(!cursor||loading)return;setLoading(true);setLoadError("");try{const response=await fetch(`/api/media/choices?cursor=${encodeURIComponent(cursor)}`,{cache:"no-store"});const body=await response.json();if(!response.ok||!Array.isArray(body.items)||body.items.some((item:PickableMedia)=>!validUuid(item.id)||typeof item.caption!=="string"||typeof item.mime_type!=="string"))throw new Error("load");setChoices(items=>[...items,...body.items.filter((item:PickableMedia)=>!items.some(value=>value.id===item.id))]);setCursor(typeof body.next==="string"?body.next:null);}catch{setLoadError("照片选项暂时未能加载，请重试。");}finally{setLoading(false);}}
  return <form action={action} onSubmit={event=>{if(submitting.current)event.preventDefault();else submitting.current=true;}} onReset={event=>event.preventDefault()} className="editor-form"><fieldset disabled={pending}><input type="hidden" name="id" value={value("id")}/><input type="hidden" name="revision" value={value("revision")}/><div className="field"><label htmlFor="title">回忆标题</label><input id="title" name="title" maxLength={200} required defaultValue={value("title")}/><FieldError name="title" state={state}/></div><div className="field"><label htmlFor="happened_on">发生日期</label><input type="date" id="happened_on" name="happened_on" required min="1900-01-01" max="2100-12-31" defaultValue={value("happened_on")}/><FieldError name="happened_on" state={state}/></div><div className="field"><label htmlFor="description">那天的故事</label><textarea id="description" name="description" rows={6} maxLength={20000} defaultValue={value("description")}/><FieldError name="description" state={state}/></div><div className="field"><span className="field-label" id="attachment-label">关联照片与视频 · 已选 {selected.size}/12</span><p className="field-hint">从已上传的内容里选择，也可以只写文字。照片会用于回忆封面。</p><div className="media-picker" role="group" aria-labelledby="attachment-label">{choices.map(item=><label key={item.id} className={`picker-item ${selected.has(item.id)?"selected":""}`}><input type="checkbox" name="media_ids" value={item.id} checked={selected.has(item.id)} disabled={!selected.has(item.id)&&selected.size>=12} onChange={event=>setSelected(current=>{const updated=new Set(current);if(event.target.checked)updated.add(item.id);else updated.delete(item.id);return updated;})}/><span className="picker-image">{item.mime_type.startsWith("image/")?<PrivateImage id={item.id} alt={item.caption||"照片"}/>:<span className="video-placeholder">视频</span>}</span><span>{item.caption||"一份小小回忆"}</span></label>)}</div>{!choices.length&&<Link href="/photos" className="text-link">先去上传照片 →</Link>}{loadError&&<p className="field-error" role="alert">{loadError}</p>}{cursor&&<button type="button" className="text-button" onClick={more} disabled={loading}>{loading?"正在加载…":"加载更多照片"}</button>}<FieldError name="media_ids" state={state}/></div><FormFeedback state={state} reveal/><div className="form-footer"><Link href="/memories" className="text-link">返回时间轴</Link><button type="submit" className="action-button">{pending?"正在保存…":initial.id?"保存修改":"珍藏这段回忆"}</button></div></fieldset></form>;
}


