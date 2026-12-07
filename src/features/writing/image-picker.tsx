"use client";
import Link from "next/link";
import {useState} from "react";
import {validUuid} from "@/features/shared/forms";
import {PrivateImage} from "@/features/media/private-image";
export type ImageChoice={id:string;caption:string;mime_type:string};
export function WritingImagePicker({choices:initial,nextCursor,selected,onChange,single=false,limit=12,label,fieldName="cover_media_id",emptyLabel="不使用封面",uploadHint="上传后可先保存文字，再回来添加。",emptyHint="还没有可选照片，也可以先只写文字。"}:{choices:ImageChoice[];nextCursor:string|null;selected:string[];onChange:(ids:string[])=>void;single?:boolean;limit?:number;label?:string;fieldName?:string;emptyLabel?:string;uploadHint?:string;emptyHint?:string}){
  const [choices,setChoices]=useState(initial.filter(item=>item.mime_type.startsWith("image/"))),[cursor,setCursor]=useState(nextCursor),[loading,setLoading]=useState(false),[error,setError]=useState("");
  async function more(){
    if(!cursor||loading)return;setLoading(true);setError("");
    try{
      const response=await fetch("/api/media/choices?cursor="+encodeURIComponent(cursor),{cache:"no-store",signal:AbortSignal.timeout(15000)});
      const body=await response.json();
      if(!response.ok||!Array.isArray(body.items)||body.items.some((item:ImageChoice)=>!validUuid(item.id)||typeof item.caption!=="string"||typeof item.mime_type!=="string"))throw Error("load");
      const incoming:ImageChoice[]=body.items;
      setChoices(current=>[...current,...incoming.filter(item=>item.mime_type.startsWith("image/")&&!current.some(value=>value.id===item.id))]);
      setCursor(typeof body.next==="string"?body.next:null);
    }catch{setError("照片选项暂时未能加载，请重试。");}finally{setLoading(false);}
  }
  const missing=selected.filter(id=>!choices.some(item=>item.id===id));
  return <div className="field">
    <span className="field-label">{label?label+(single?" · 可选":" · "+selected.length+"/"+limit):single?"信的封面 · 可选":"这一页的照片 · "+selected.length+"/"+limit}</span>
    <p className="field-hint">从已上传的照片中选择。<Link href="/photos" target="_blank" rel="noopener" className="text-link">在新窗口上传照片 →</Link> {uploadHint}</p>
    {single&&<button type="button" className="text-button" onClick={()=>onChange([])} aria-pressed={selected.length===0}>{emptyLabel}</button>}
    <div className="media-picker" role="group" aria-label={label??(single?"选择情书封面":"选择日记照片")}>
      {choices.map(item=><label key={item.id} className={"picker-item "+(selected.includes(item.id)?"selected":"")}>
        <input type={single?"radio":"checkbox"} name={single?(fieldName==="cover_media_id"?"cover-choice":fieldName+"-choice"):undefined} value={item.id} checked={selected.includes(item.id)}
          disabled={!single&&!selected.includes(item.id)&&selected.length>=limit}
          onChange={event=>onChange(single?[item.id]:event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id))}/>
        <span className="picker-image"><PrivateImage id={item.id} alt={item.caption||"照片"}/></span>
        <span>{item.caption||"一张生活的照片"}</span>
      </label>)}
    </div>
    {missing.length>0&&<p className="field-error">有 {missing.length} 张已选照片当前不可用。<button type="button" className="text-button" onClick={()=>onChange(selected.filter(id=>!missing.includes(id)))}>取消这些选择</button></p>}
    {selected.map(id=><input key={id} type="hidden" name={single?fieldName:"media_ids"} value={id}/>)}
    {!choices.length&&!cursor&&<p className="field-hint">{emptyHint}</p>}
    {error&&<p className="field-error" role="alert">{error}</p>}
    {cursor&&<button type="button" className="text-button" disabled={loading} onClick={more}>{loading?"正在加载…":"加载更多照片"}</button>}
  </div>;
}
