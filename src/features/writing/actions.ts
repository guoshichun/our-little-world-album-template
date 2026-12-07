"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { privateContext, type PrivateContext } from "@/features/shared/private-data";
import { textField, validUuid, validRevision, type FormState } from "@/features/shared/forms";
import { validateWriting, type WritingKind } from "./validation";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

async function save(kind:WritingKind, form:FormData):Promise<FormState>{
  const {client}=await privateContext();
  const {values,ids,tags,valid,errors}=validateWriting(form,kind);
  if(!valid)return {status:"error",message:"请检查表单中标出的内容。",values,errors};
  const deadline=AbortSignal.timeout(15000);
  let savedId:string|null=null;
  try{
    const result=kind==="letter"
      ? await client.rpc("save_letter",{p_id:values.id||null,p_revision:values.revision||null,p_title:values.title,p_body:values.body,p_written_on:values.date,p_cover_media_id:values.cover_media_id||null,p_status:values.status}).abortSignal(deadline).retry(false)
      : await client.rpc("save_diary",{p_id:values.id||null,p_revision:values.revision||null,p_title:values.title,p_source:values.body,p_entry_on:values.date,p_media_ids:ids,p_tags:tags}).abortSignal(deadline).retry(false);
    if(demoWriteBlocked(result.error))return {status:"error",message:DEMO_SAVE_MESSAGE,values};
    if(result.error?.code==="PGRST202"||result.error?.code==="42883")return {status:"error",message:"保存服务尚未准备好，请先完成第五阶段数据库更新。",values};
    if(["PT409","40001"].includes(result.error?.code??""))return {status:"error",message:"这篇文字已被修改或移除。当前草稿已保留，请先核对最新版本。",values};
    if(deadline.aborted)return {status:"error",message:"等待保存结果超时，尚未确认是否保存。请先在列表核对，避免重复提交。",values};
    if(result.error||!result.data)return {status:"error",message:"尚未确认保存。请检查选中的照片是否仍可用，并先在列表核对。",values};
    savedId=result.data;
  }catch{return {status:"error",message:"连接中断，保存结果尚未确认。请先在列表核对，避免重复提交。",values};}
  const base=kind==="letter"?"/letters":"/diary";
  revalidatePath(base);revalidatePath(base+"/"+savedId);revalidatePath("/");
  redirect(base+"/"+savedId+"?notice=saved");
}
export async function saveLetter(_state:FormState,form:FormData){return save("letter",form);}
export async function saveDiary(_state:FormState,form:FormData){return save("diary",form);}

async function change(context:PrivateContext,kind:WritingKind,form:FormData):Promise<FormState>{
  const id=textField(form,"id"),revision=textField(form,"revision"),operation=textField(form,"operation");
  const allowed=kind==="letter"?["trash","restore","favorite","unfavorite"]:["trash","restore"];
  if(!validUuid(id)||!validRevision(revision)||!allowed.includes(operation))return {status:"error",message:"记录状态失效，请刷新后重试。"};
  const deadline=AbortSignal.timeout(15000);
  try{
    const favorite=operation==="favorite"||operation==="unfavorite";
    const deletedAt=operation==="trash"?new Date().toISOString():null;
    let query=(kind==="letter"
      ? context.client.from("letters").update(favorite?{is_favorite:operation==="favorite"}:{deleted_at:deletedAt})
      : context.client.from("diary_entries").update({deleted_at:deletedAt}))
      .eq("user_id",context.user.id).eq("id",id).eq("updated_at",revision);
    query=operation==="restore"?query.not("deleted_at","is",null):query.is("deleted_at",null);
    const {data,error}=await query.select("id").abortSignal(deadline).retry(false).maybeSingle();
    if(demoWriteBlocked(error))return {status:"error",message:DEMO_SAVE_MESSAGE};
    if(error||!data)return {status:"error",message:"记录已被修改或操作结果未确认，请刷新核对。"};
  }catch{return {status:"error",message:"连接中断，操作结果尚未确认，请刷新核对。"};}
  const base=kind==="letter"?"/letters":"/diary";
  revalidatePath(base);revalidatePath(base+"/"+id);revalidatePath("/");
  if(operation==="favorite"||operation==="unfavorite")return {status:"success",message:operation==="favorite"?"已收藏。":"已取消收藏。"};
  redirect(base+"?notice="+(operation==="trash"?"removed":"restored"));
}
export async function changeLetter(_state:FormState,form:FormData){return change(await privateContext(),"letter",form);}
export async function changeDiary(_state:FormState,form:FormData){return change(await privateContext(),"diary",form);}
