"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MEDIA_ACCEPT, formatBytes } from "./constants";
import { validateBrowserFile } from "./validation";
import { BrowserDirectUpload } from "./browser-direct-upload";

type QueueItem={id:string;file:File;status:"ready"|"uploading"|"processing"|"success"|"error"|"uncertain"|"invalid";progress:number;message:string};
export function UploadPanel({albumId="",albums=[]}:{albumId?:string;albums?:{id:string;name:string}[]}){
  const [queue,setQueue]=useState<QueueItem[]>([]),[busy,setBusy]=useState(false),[targetAlbum,setTargetAlbum]=useState(albumId),[queueNotice,setQueueNotice]=useState("");
  const running=useRef(false),nextQueueId=useRef(0);const router=useRouter();
  const preparedUploads=useRef(new Map<string,BrowserDirectUpload>());
  function change(id:string,update:Partial<QueueItem>){setQueue(items=>items.map(item=>item.id===id?{...item,...update}:item));}
  async function upload(item:QueueItem){
    let task=preparedUploads.current.get(item.id);
    if(!task){task=new BrowserDirectUpload(item.file,targetAlbum);preparedUploads.current.set(item.id,task);}
    await task.run(update=>{change(item.id,update);if(update.status==="success")preparedUploads.current.delete(item.id);});
  }
  async function run(items:QueueItem[]){if(running.current)return;running.current=true;setBusy(true);try{for(const item of items)await upload(item);}finally{running.current=false;setBusy(false);router.refresh();}}
  return <section className="card upload-panel"><div className="card-head"><h2>留下新的照片与视频</h2><span className="eyebrow">KEEP A MOMENT</span></div><p className="field-hint">图片支持 JPEG、PNG、WebP、GIF、AVIF；视频支持 MP4、WebM、MOV。单文件不超过 50 MiB。HEIC 请先导出为 JPEG。</p>
    {!albumId&&<div className="field upload-album"><label htmlFor="upload_album">保存到相册</label><select id="upload_album" value={targetAlbum} onChange={event=>setTargetAlbum(event.target.value)} disabled={busy}><option value="">暂不分类</option>{albums.map(album=><option key={album.id} value={album.id}>{album.name}</option>)}</select></div>}
    <div className="upload-controls"><input id="media_files" type="file" accept={MEDIA_ACCEPT} multiple disabled={busy||queue.length>=20} onChange={event=>{
      const files=Array.from(event.target.files??[]);const capacity=20-queue.length;
      setQueueNotice(files.length>capacity?`队列最多 20 个文件，本次仅加入前 ${capacity} 个。`:"");
      // These IDs only identify this mounted component's queue, not stored files.
      const selected=files.slice(0,capacity).map(file=>{const error=validateBrowserFile(file);return {id:`upload-${++nextQueueId.current}`,file,status:error?"invalid":"ready",progress:0,message:error??"待上传"} as QueueItem;});
      setQueue(items=>[...items,...selected]);event.target.value="";
    }}/><label htmlFor="media_files" className="field-hint">每次队列最多 20 个文件</label><button type="button" className="action-button" disabled={busy||!queue.some(item=>item.status==="ready")} onClick={()=>run(queue.filter(item=>item.status==="ready"))}>{busy?"正在上传…":"开始上传"}</button></div>
    {queue.length>0&&<ul className="upload-queue">{queue.map(item=><li key={item.id}><div><strong>{item.file.name}</strong><span>{formatBytes(item.file.size)}</span><p role="status" aria-live="polite" className={item.status==="error"||item.status==="invalid"?"field-error":"field-hint"}>{item.message}</p>{item.status==="uploading"&&<progress value={item.progress} max={100} aria-label={`${item.file.name}传输进度`}/>}</div><div className="queue-actions">{["error","uncertain"].includes(item.status)&&<button type="button" className="text-button" disabled={busy} onClick={()=>run([item])}>{item.status==="uncertain"?"已核对，继续核对上传":"重试"}</button>}{!["uploading","processing"].includes(item.status)&&<button type="button" className="text-button muted" disabled={busy} onClick={()=>{preparedUploads.current.delete(item.id);setQueue(items=>items.filter(value=>value.id!==item.id));}}>移出队列</button>}</div></li>)}</ul>}
    {queueNotice&&<p className="field-hint" role="status">{queueNotice}</p>}
    {queue.some(item=>item.status==="uncertain")&&<button type="button" className="text-button" onClick={()=>router.refresh()} disabled={busy}>刷新相册核对结果</button>}
  </section>;
}
