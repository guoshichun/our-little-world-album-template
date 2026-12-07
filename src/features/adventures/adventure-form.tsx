"use client";
import Link from "next/link";
import {useActionState,useEffect,useRef,useState} from "react";
import {INITIAL_FORM_STATE,type FormState} from "@/features/shared/forms";
import {FormFeedback,FieldError} from "@/features/shared/form-feedback";
import {WritingImagePicker,type ImageChoice} from "@/features/writing/image-picker";
import {WISH_STATUSES,type AdventureKind,type AdventureValues} from "./validation";
import {saveWish,saveTrip} from "./actions";
import {submitAdventure} from "./submit";

export function AdventureForm({kind,initial,today,choices=[],nextCursor=null}:{kind:AdventureKind;initial:AdventureValues;today:string;choices?:ImageChoice[];nextCursor?:string|null}){
  const wish=kind==="wish",base=wish?"/wishes":"/trips",submitting=useRef(false);
  const [dirty,setDirty]=useState(false),[status,setStatus]=useState(initial.status),[completed,setCompleted]=useState(initial.completed_on);
  const [selected,setSelected]=useState(initial.media_ids?initial.media_ids.split(","):[]);
  const [state,action,pending]=useActionState(async(previous:FormState,form:FormData)=>{
    try{return await submitAdventure(wish?saveWish:saveTrip,previous,form,kind);}
    finally{submitting.current=false;}
  },INITIAL_FORM_STATE);
  useEffect(()=>{
    if(!dirty)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warn);return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  return <form action={action} className="editor-form adventure-editor" onChange={()=>setDirty(true)} onReset={event=>event.preventDefault()}
    onSubmit={event=>{if(submitting.current)event.preventDefault();else submitting.current=true;}}>
    <fieldset disabled={pending}>
      <input type="hidden" name="id" value={initial.id}/><input type="hidden" name="revision" value={initial.revision}/>
      <div className="field"><label htmlFor="adventure-title">{wish?"想一起实现的事":"这段旅程的名字"}</label>
        <input id="adventure-title" name="title" required maxLength={200} defaultValue={initial.title} aria-invalid={!!state.errors?.title}/><FieldError name="title" state={state}/></div>
      {wish?<>
        <div className="form-grid"><div className="field"><label htmlFor="wish-category">分类 · 可选</label><input id="wish-category" name="category" maxLength={80} defaultValue={initial.category} placeholder="例如：生活、美食、远方"/><FieldError name="category" state={state}/></div>
          <div className="field"><label htmlFor="wish-status">现在的状态</label><select id="wish-status" name="status" value={status} onChange={event=>{setStatus(event.target.value);if(event.target.value==="completed"&&!completed)setCompleted(today);}}>
            {Object.entries(WISH_STATUSES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><FieldError name="status" state={state}/></div></div>
        {status==="completed"?<div className="field"><label htmlFor="wish-completed">一起实现的日期</label><input id="wish-completed" name="completed_on" type="date" required min="1900-01-01" max="2100-12-31" value={completed} onChange={event=>setCompleted(event.target.value)}/><FieldError name="completed_on" state={state}/></div>:<input type="hidden" name="completed_on" value=""/>}
      </>:<>
        <div className="field"><label htmlFor="trip-destination">去过或想去的地方</label><input id="trip-destination" name="destination" required maxLength={300} defaultValue={initial.destination} placeholder="例如：天津 · 海河边"/><FieldError name="destination" state={state}/></div>
        <div className="form-grid"><div className="field"><label htmlFor="trip-start">出发日期</label><input id="trip-start" name="started_on" type="date" required min="1900-01-01" max="2100-12-31" defaultValue={initial.started_on}/><FieldError name="started_on" state={state}/></div>
          <div className="field"><label htmlFor="trip-end">结束日期 · 可选</label><input id="trip-end" name="ended_on" type="date" min="1900-01-01" max="2100-12-31" defaultValue={initial.ended_on}/><p className="field-hint">未结束或尚未确定时，可以留空。</p><FieldError name="ended_on" state={state}/></div></div>
      </>}
      <div className="field"><label htmlFor="adventure-description">{wish?"心愿里的小细节 · 可选":"沿途想记住的事 · 可选"}</label><textarea id="adventure-description" name="description" rows={8} maxLength={wish?10000:20000} defaultValue={initial.description}/><FieldError name="description" state={state}/></div>
      {!wish&&<><WritingImagePicker choices={choices} nextCursor={nextCursor} selected={selected} onChange={ids=>{setSelected(ids);setDirty(true);}} limit={24} label="旅途中的照片"/>
        <p className="field-hint">第一张选中的照片用作封面。旅程时间轴按照片的拍摄日期分组，未填写日期的照片单独保留。</p><FieldError name="media_ids" state={state}/></>}
      <FieldError name="id" state={state}/><FormFeedback state={state} reveal/>
      {state.status==="error"&&<p className="field-hint">内容仍在当前页面。<Link href={base} target="_blank" rel="noopener" className="text-link">在新窗口核对是否已保存 →</Link></p>}
      <div className="form-footer"><Link href={base} className="text-link" onClick={event=>{if(dirty&&!window.confirm("这页还有未保存的内容，确认离开吗？"))event.preventDefault();}}>返回{wish?"愿望清单":"旅行记录"}</Link>
        <button type="submit" className="action-button">{pending?"正在保存…":initial.id?"保存修改":wish?"留住这个愿望":"保存这段旅程"}</button></div>
    </fieldset>
  </form>;
}
