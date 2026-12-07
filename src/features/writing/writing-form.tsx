"use client";
import Link from "next/link";
import {useActionState,useRef,useState,useEffect} from "react";
import {saveLetter,saveDiary} from "./actions";
import {submitWritingDraft} from "./submit-writing";
import {RichText} from "./rich-text";
import {BODY_LIMIT,type WritingValues,type WritingKind} from "./validation";
import {WritingImagePicker,type ImageChoice} from "./image-picker";
import {INITIAL_FORM_STATE,type FormState} from "@/features/shared/forms";
import {FormFeedback,FieldError} from "@/features/shared/form-feedback";

export function WritingForm({kind,initial,choices,nextCursor}:{kind:WritingKind;initial:WritingValues;choices:ImageChoice[];nextCursor:string|null}){
  const isLetter=kind==="letter",base=isLetter?"/letters":"/diary";
  const submitting=useRef(false),textarea=useRef<HTMLTextAreaElement>(null);
  const [body,setBody]=useState(initial.body),[preview,setPreview]=useState(false),[dirty,setDirty]=useState(false);
  const [selected,setSelected]=useState(initial.media_ids?initial.media_ids.split(","):[]);
  const [cover,setCover]=useState(initial.cover_media_id?[initial.cover_media_id]:[]);
  const [state,action,pending]=useActionState(async(previous:FormState,form:FormData)=>{
    try{return await submitWritingDraft(isLetter?saveLetter:saveDiary,previous,form,kind);}
    finally{submitting.current=false;}
  },INITIAL_FORM_STATE);
  useEffect(()=>{
    if(!dirty)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  function format(prefix:string,suffix=""){
    const element=textarea.current;if(!element)return;
    const start=element.selectionStart,end=element.selectionEnd;
    const linePrefix=suffix===""&&start>0&&body[start-1]!=="\n"?"\n":"";
    const value=body.slice(0,start)+linePrefix+prefix+body.slice(start,end)+suffix+body.slice(end);
    if(value.length>BODY_LIMIT)return;
    setBody(value);setDirty(true);setPreview(false);
    requestAnimationFrame(()=>{element.focus();element.setSelectionRange(start+linePrefix.length+prefix.length,end+linePrefix.length+prefix.length);});
  }
  return <form action={action} className="editor-form writing-editor" onChange={()=>setDirty(true)}
    onReset={event=>event.preventDefault()} onSubmit={event=>{if(submitting.current)event.preventDefault();else submitting.current=true;}}>
    <fieldset disabled={pending}>
      <input type="hidden" name="id" value={initial.id}/><input type="hidden" name="revision" value={initial.revision}/>
      <div className="field"><label htmlFor="writing-title">{isLetter?"这封信的名字":"今天的标题"}</label>
        <input id="writing-title" name="title" required maxLength={200} defaultValue={initial.title} aria-invalid={!!state.errors?.title}/><FieldError name="title" state={state}/></div>
      <div className="form-grid">
        <div className="field"><label htmlFor="writing-date">{isLetter?"写信日期":"日记日期"}</label><input id="writing-date" name="date" type="date" required min="1900-01-01" max="2100-12-31" defaultValue={initial.date}/><FieldError name="date" state={state}/></div>
        {isLetter?<div className="field"><label htmlFor="writing-status">保存为</label><select id="writing-status" name="status" defaultValue={initial.status}><option value="draft">草稿 · 慢慢写</option><option value="published">珍藏 · 放进信笺</option></select><p className="field-hint">两人共用同一账号，草稿也会共同可见。</p><FieldError name="status" state={state}/></div>
        :<div className="field"><label htmlFor="writing-tags">标签 · 可选</label><input id="writing-tags" name="tags" maxLength={500} defaultValue={initial.tags} placeholder="例如：日常，约会，旅行"/><p className="field-hint">用逗号分开，最多 10 个。</p><FieldError name="tags" state={state}/></div>}
      </div>
      <div className="field">
        <div className="writing-label"><label htmlFor="writing-body">{isLetter?"想对你说的话":"把今天写下来"}</label><span>{body.length}/{BODY_LIMIT}</span></div>
        {!isLetter&&<div className="writing-format" role="group" aria-label="日记排版工具">
          <button type="button" onClick={()=>format("## ")}>标题</button><button type="button" onClick={()=>format("**","**")}><strong>加粗</strong></button>
          <button type="button" onClick={()=>format("*","*")}><em>斜体</em></button><button type="button" onClick={()=>format("> ")}>引用</button>
          <button type="button" onClick={()=>format("- ")}>列表</button>
          <button type="button" aria-pressed={preview} onClick={()=>setPreview(value=>!value)}>{preview?"继续编辑":"预览排版"}</button>
        </div>}
        <textarea ref={textarea} id="writing-body" name="body" rows={isLetter?14:16} maxLength={BODY_LIMIT} value={body}
          onChange={event=>setBody(event.target.value)} aria-invalid={!!state.errors?.body} hidden={preview} placeholder={isLetter?"亲爱的，今天忽然想告诉你……":"不必写得很长，留住一件小事就好。"}/>
        {preview&&<section className="writing-preview" aria-label="日记排版预览"><RichText source={body}/></section>}
        {!isLetter&&<p className="field-hint">选中文字后可点加粗或斜体；标题、引用和列表按行排版。预览即阅读效果。</p>}
        <FieldError name="body" state={state}/>
      </div>
      <WritingImagePicker choices={choices} nextCursor={nextCursor} single={isLetter} selected={isLetter?cover:selected}
        onChange={ids=>{setDirty(true);if(isLetter)setCover(ids);else setSelected(ids);}}/>
      <FieldError name={isLetter?"cover_media_id":"media_ids"} state={state}/>
      <FieldError name="id" state={state}/><FormFeedback state={state} reveal/>
      {state.status==="error"&&<p className="field-hint">草稿仍在当前页面。<Link href={base} target="_blank" rel="noopener" className="text-link">在新窗口核对是否已保存 →</Link></p>}
      <div className="form-footer"><Link href={base} className="text-link" onClick={event=>{if(dirty&&!window.confirm("这页还有未保存的文字，确认离开吗？"))event.preventDefault();}}>返回{isLetter?"情书空间":"日记"}</Link>
        <button type="submit" className="action-button">{pending?"正在保存…":initial.id?"保存修改":isLetter?"保存这封信":"保存这一页"}</button></div>
    </fieldset>
  </form>;
}
