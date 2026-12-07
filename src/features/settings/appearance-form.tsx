"use client";
import Link from "next/link";
import {useActionState,useEffect,useRef,useState} from "react";
import {INITIAL_FORM_STATE,type FormState} from "@/features/shared/forms";
import {FieldError,FormFeedback} from "@/features/shared/form-feedback";
import {submitForm} from "@/features/shared/submit-form";
import {WritingImagePicker,type ImageChoice} from "@/features/writing/image-picker";
import {THEMES,validateAppearance,type AppearanceValues} from "./appearance-validation";
import {saveAppearance} from "./appearance-actions";
export function AppearanceForm({initial,choices,nextCursor}:{initial:AppearanceValues;choices:ImageChoice[];nextCursor:string|null}){
  const [theme,setTheme]=useState(initial.theme),[a,setA]=useState(initial.partner_a_avatar_media_id?[initial.partner_a_avatar_media_id]:[]),[b,setB]=useState(initial.partner_b_avatar_media_id?[initial.partner_b_avatar_media_id]:[]),[dirty,setDirty]=useState(false),submitting=useRef(false);
  const [state,action,pending]=useActionState(async(previous:FormState,form:FormData)=>{try{return await submitForm(saveAppearance,previous,form,data=>validateAppearance(data).values);}finally{submitting.current=false;}},INITIAL_FORM_STATE);
  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
  return <form action={action} className="editor-form appearance-editor" onChange={()=>setDirty(true)} onReset={event=>event.preventDefault()} onSubmit={event=>{if(submitting.current)event.preventDefault();else submitting.current=true;}}><fieldset disabled={pending}>
    <input type="hidden" name="revision" value={initial.revision}/>
    <div className="form-section-heading"><span className="eyebrow">A MOOD FOR OUR DAYS</span><h2 className="serif">喜欢这里的哪一种颜色</h2><p>保存后两个人的页面都会使用这个主题。</p></div>
    <div className="theme-choices" role="group" aria-label="网站主题">{Object.entries(THEMES).map(([key,item])=><label key={key} className={"theme-choice "+(theme===key?"selected":"")}><input type="radio" name="theme" value={key} checked={theme===key} onChange={()=>setTheme(key)}/><span className={"theme-swatch "+key} aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.description}</small></span></label>)}</div>
    <FieldError name="theme" state={state}/><div className="appearance-preview" data-theme={theme}><span className="eyebrow">JUST A LITTLE PREVIEW</span><h3 className="serif">日子有光，也有你。</h3><p>这是当前选择的配色预览，保存后才会应用。</p><span className="appearance-preview-mark">OUR LITTLE WORLD</span></div>
    <div className="form-section-heading"><span className="eyebrow">YOU & ME</span><h2 className="serif">给两个人，选一张喜欢的照片</h2><p>未设置或照片不可用时，仍显示昵称首字。</p></div>
    <WritingImagePicker single label="你的头像" fieldName="partner_a_avatar_media_id" emptyLabel="暂不设置头像" emptyHint="还没有可选照片，可以先用昵称首字作为标记。" uploadHint="上传新照片后，重新打开本页即可选择。" choices={choices} nextCursor={nextCursor} selected={a} onChange={ids=>{setA(ids);setDirty(true);}}/>
    <FieldError name="partner_a_avatar_media_id" state={state}/>
    <WritingImagePicker single label="另一半的头像" fieldName="partner_b_avatar_media_id" emptyLabel="暂不设置头像" emptyHint="还没有可选照片，可以先用昵称首字作为标记。" uploadHint="上传新照片后，重新打开本页即可选择。" choices={choices} nextCursor={nextCursor} selected={b} onChange={ids=>{setB(ids);setDirty(true);}}/>
    <FieldError name="partner_b_avatar_media_id" state={state}/><FieldError name="revision" state={state}/><FormFeedback state={state} reveal/>
    {state.status==="error"&&<p className="field-hint">选项仍在当前页面。<Link href="/settings/appearance" target="_blank" rel="noopener" className="text-link">在新窗口核对已保存设置 →</Link></p>}
    <div className="form-footer"><Link href="/settings" className="text-link" onClick={event=>{if(dirty&&!window.confirm("外观选项尚未保存，确认离开吗？"))event.preventDefault();}}>回到网站资料</Link><button className="action-button" type="submit">{pending?"正在保存…":"保存头像与主题"}</button></div>
  </fieldset></form>;
}
