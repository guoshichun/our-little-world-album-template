"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {privateContext,type PrivateContext} from "@/features/shared/private-data";
import {textField,validUuid,validRevision,type FormState} from "@/features/shared/forms";
import {validateAdventure,type AdventureKind} from "./validation";
import {DEMO_SAVE_MESSAGE,demoWriteBlocked} from "@/features/shared/demo-guard";

async function save(kind:AdventureKind,form:FormData):Promise<FormState>{
  const {client}=await privateContext();
  const {values,ids,errors,valid}=validateAdventure(form,kind);
  if(!valid)return {status:"error",message:"请检查表单中标出的内容。",errors,values};
  const deadline=AbortSignal.timeout(15000);let savedId:string|null=null;
  try{
    const result=kind==="wish"
      ?await client.rpc("save_wish",{p_id:values.id||null,p_revision:values.revision||null,p_title:values.title,p_description:values.description,p_category:values.category,p_status:values.status,p_completed_on:values.completed_on||null}).abortSignal(deadline).retry(false)
      :await client.rpc("save_trip",{p_id:values.id||null,p_revision:values.revision||null,p_title:values.title,p_destination:values.destination,p_started_on:values.started_on,p_ended_on:values.ended_on||null,p_description:values.description,p_media_ids:ids}).abortSignal(deadline).retry(false);
    if(demoWriteBlocked(result.error))return {status:"error",message:DEMO_SAVE_MESSAGE,values};
    if(["PGRST202","42883"].includes(result.error?.code??""))return {status:"error",message:"保存服务尚未准备好，请先完成第六阶段数据库更新。",values};
    if(["PT409","40001"].includes(result.error?.code??""))return {status:"error",message:"这条记录已被修改或移除。草稿仍在，请先核对最新版本。",values};
    if(deadline.aborted)return {status:"error",message:"等待保存结果超时，尚未确认是否保存。请先到列表核对，避免重复提交。",values};
    if(result.error||!result.data)return {status:"error",message:"保存结果尚未确认，请核对列表和所选照片是否仍可用。",values};
    savedId=result.data;
  }catch{return {status:"error",message:"连接中断，保存结果尚未确认。请先到列表核对，避免重复提交。",values};}
  const base=kind==="wish"?"/wishes":"/trips";
  revalidatePath(base);revalidatePath(base+"/"+savedId);
  redirect(base+"/"+savedId+"?notice=saved");
}
export async function saveWish(_state:FormState,form:FormData){return save("wish",form);}
export async function saveTrip(_state:FormState,form:FormData){return save("trip",form);}

async function lifecycle(context:PrivateContext,kind:AdventureKind,form:FormData):Promise<FormState>{
  const id=textField(form,"id"),revision=textField(form,"revision"),operation=textField(form,"operation");
  if(!validUuid(id)||!validRevision(revision)||!["trash","restore"].includes(operation))return {status:"error",message:"记录状态失效，请刷新后重试。"};
  const deadline=AbortSignal.timeout(15000);
  try{
    let query=context.client.from(kind==="wish"?"wishes":"trips").update({deleted_at:operation==="trash"?new Date().toISOString():null})
      .eq("user_id",context.user.id).eq("id",id).eq("updated_at",revision);
    query=operation==="restore"?query.not("deleted_at","is",null):query.is("deleted_at",null);
    const {data,error}=await query.select("id").abortSignal(deadline).retry(false).maybeSingle();
    if(demoWriteBlocked(error))return {status:"error",message:DEMO_SAVE_MESSAGE};
    if(error||!data)return {status:"error",message:"记录已被修改或操作结果未确认，请刷新核对。"};
  }catch{return {status:"error",message:"连接中断，操作结果尚未确认，请刷新核对。"};}
  const base=kind==="wish"?"/wishes":"/trips";
  revalidatePath(base);revalidatePath(base+"/"+id);
  redirect(base+"?notice="+(operation==="trash"?"removed":"restored"));
}
export async function changeWish(_state:FormState,form:FormData){return lifecycle(await privateContext(),"wish",form);}
export async function changeTrip(_state:FormState,form:FormData){return lifecycle(await privateContext(),"trip",form);}
