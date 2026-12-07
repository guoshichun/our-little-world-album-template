"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {privateContext} from "@/features/shared/private-data";
import {textField,validRevision,validUuid,type FormState} from "@/features/shared/forms";
import {validateSong} from "./validation";
import {resolveMusicLink} from "./resolve-link";
import {DEMO_SAVE_MESSAGE,demoWriteBlocked} from "@/features/shared/demo-guard";
export async function saveSong(_state:FormState,form:FormData):Promise<FormState>{
  const {client}=await privateContext();const {values,link,errors,valid}=validateSong(form);
  if(!valid)return {status:"error",message:"请检查表单中标出的内容。",errors,values};
  let id:string|null=null;const deadline=AbortSignal.timeout(15000);
  try{
    let officialUrl:string|null=null;
    if(link){const resolved=await resolveMusicLink(link,deadline);if(resolved.error)return {status:"error",message:resolved.error,errors:{official_url:resolved.error},values};officialUrl=resolved.url;}
    const result=await client.rpc("save_song",{p_id:values.id||null,p_revision:values.revision||null,p_title:values.title,p_artist:values.artist,p_official_url:officialUrl,p_cover_media_id:values.cover_media_id||null,p_playlist:values.playlist,p_note:values.note}).abortSignal(deadline).retry(false);
    if(demoWriteBlocked(result.error))return {status:"error",message:DEMO_SAVE_MESSAGE,values};
    if(["PGRST202","42883"].includes(result.error?.code??""))return {status:"error",message:"保存服务尚未准备好，请先完成第七阶段数据库更新。",values};
    if(["PT409","40001"].includes(result.error?.code??""))return {status:"error",message:"这首歌的资料已被修改或移除。草稿保留，请先核对最新版本。",values};
    if(deadline.aborted)return {status:"error",message:"等待保存结果超时，尚未确认是否保存。请先到列表核对，避免重复提交。",values};
    if(result.error||!result.data)return {status:"error",message:"保存结果尚未确认，请核对列表和选中的封面是否仍可用。",values};
    id=result.data;
  }catch{return {status:"error",message:"连接中断，保存结果尚未确认。请先到列表核对，避免重复提交。",values};}
  revalidatePath("/music");revalidatePath("/music/"+id);redirect("/music/"+id+"?notice=saved");
}
export async function changeSong(_state:FormState,form:FormData):Promise<FormState>{
  const {client,user}=await privateContext(),id=textField(form,"id"),revision=textField(form,"revision"),operation=textField(form,"operation");
  if(!validUuid(id)||!validRevision(revision)||!["trash","restore"].includes(operation))return {status:"error",message:"记录状态失效，请刷新后重试。"};
  try{
    let query=client.from("songs").update({deleted_at:operation==="trash"?new Date().toISOString():null}).eq("user_id",user.id).eq("id",id).eq("updated_at",revision);
    query=operation==="restore"?query.not("deleted_at","is",null):query.is("deleted_at",null);
    const result=await query.select("id").abortSignal(AbortSignal.timeout(15000)).retry(false).maybeSingle();
    if(demoWriteBlocked(result.error))return {status:"error",message:DEMO_SAVE_MESSAGE};
    if(result.error||!result.data)return {status:"error",message:"资料已被修改或操作结果未确认，请刷新核对。"};
  }catch{return {status:"error",message:"连接中断，操作结果尚未确认，请刷新核对。"};}
  revalidatePath("/music");revalidatePath("/music/"+id);redirect("/music?notice="+(operation==="trash"?"removed":"restored"));
}
