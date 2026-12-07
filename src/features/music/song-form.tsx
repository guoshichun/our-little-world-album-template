"use client";
import Link from "next/link";
import {useActionState,useEffect,useRef,useState} from "react";
import {INITIAL_FORM_STATE,type FormState} from "@/features/shared/forms";
import {FieldError,FormFeedback} from "@/features/shared/form-feedback";
import {submitForm} from "@/features/shared/submit-form";
import {WritingImagePicker,type ImageChoice} from "@/features/writing/image-picker";
import {saveSong,changeSong} from "./actions";
import {validateSong,type SongValues} from "./validation";
import {StateControl} from "@/features/shared/state-control";
export function SongLifecycle({id,revision,deleted=false}:{id:string;revision:string;deleted?:boolean}){
  return <StateControl id={id} revision={revision} deleted={deleted} label="歌曲" description="只移除歌曲资料，私人封面照片仍会保留，之后可恢复。" action={(state,form)=>submitForm(changeSong,state,form,()=>({}))}/>;
}
export function SongForm({initial,choices,nextCursor}:{initial:SongValues;choices:ImageChoice[];nextCursor:string|null}){
  const [selected,setSelected]=useState(initial.cover_media_id?[initial.cover_media_id]:[]),[dirty,setDirty]=useState(false),submitting=useRef(false);
  const [state,action,pending]=useActionState(async(previous:FormState,form:FormData)=>{try{return await submitForm(saveSong,previous,form,data=>validateSong(data).values);}finally{submitting.current=false;}},INITIAL_FORM_STATE);
  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
  return <form action={action} className="editor-form song-editor" onChange={()=>setDirty(true)} onReset={event=>event.preventDefault()} onSubmit={event=>{if(submitting.current)event.preventDefault();else submitting.current=true;}}><fieldset disabled={pending}>
    <input type="hidden" name="id" value={initial.id}/><input type="hidden" name="revision" value={initial.revision}/>
    <div className="form-grid"><div className="field"><label htmlFor="song-title">歌名</label><input id="song-title" name="title" required maxLength={200} defaultValue={initial.title}/><FieldError name="title" state={state}/></div><div className="field"><label htmlFor="song-artist">歌手 · 可选</label><input id="song-artist" name="artist" maxLength={200} defaultValue={initial.artist}/><FieldError name="artist" state={state}/></div></div>
    <div className="field"><label htmlFor="song-playlist">放进歌单 · 可选</label><input id="song-playlist" name="playlist" maxLength={100} defaultValue={initial.playlist} placeholder="例如：一起散步、雨天、写给你"/><FieldError name="playlist" state={state}/></div>
    <div className="field"><label htmlFor="song-url">平台分享链接 · 可选</label><input id="song-url" name="official_url" type="text" inputMode="url" autoComplete="url" spellCheck={false} maxLength={4096} defaultValue={initial.official_url} placeholder="可粘贴完整分享文案或歌曲链接"/><p className="field-hint">支持 Spotify、Apple Music、网易云音乐、QQ 音乐和 YouTube 的网页版链接，也支持整段分享文案和网易云短链。保存后在平台打开，不上传音频。</p><FieldError name="official_url" state={state}/></div>
    <div className="field"><label htmlFor="song-note">听到这首歌时，想到的事 · 可选</label><textarea id="song-note" name="note" rows={6} maxLength={4000} defaultValue={initial.note}/><FieldError name="note" state={state}/></div>
    <WritingImagePicker single label="我们的封面" choices={choices} nextCursor={nextCursor} selected={selected} onChange={ids=>{setSelected(ids);setDirty(true);}} emptyHint="还没有可选照片，也可以先保存歌曲资料。" uploadHint="也可以先保存歌曲，上传新照片后再回来添加。"/>
    <FieldError name="cover_media_id" state={state}/><FieldError name="id" state={state}/><FormFeedback state={state} reveal/>
    {state.status==="error"&&<p className="field-hint">草稿仍在当前页面。<Link href="/music" target="_blank" rel="noopener" className="text-link">在新窗口核对 →</Link></p>}
    <div className="form-footer"><Link href="/music" className="text-link" onClick={event=>{if(dirty&&!window.confirm("还有未保存的歌曲资料，确认离开吗？"))event.preventDefault();}}>返回音乐空间</Link><button type="submit" className="action-button">{pending?"正在保存…":initial.id?"保存修改":"留下这首歌"}</button></div>
  </fieldset></form>;
}
