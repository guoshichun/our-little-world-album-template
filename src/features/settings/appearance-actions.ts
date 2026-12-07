"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {privateContext} from "@/features/shared/private-data";
import type {FormState} from "@/features/shared/forms";
import {validateAppearance} from "./appearance-validation";
import {DEMO_SAVE_MESSAGE,demoWriteBlocked} from "@/features/shared/demo-guard";
export async function saveAppearance(_state:FormState,form:FormData):Promise<FormState>{
  const {client}=await privateContext();const {values,errors,valid}=validateAppearance(form);
  if(!valid)return {status:"error",message:"请检查头像和主题选项。",values,errors};
  const deadline=AbortSignal.timeout(15000);
  try{
    const result=await client.rpc("save_appearance",{p_revision:values.revision,p_theme:values.theme,p_avatar_a:values.partner_a_avatar_media_id||null,p_avatar_b:values.partner_b_avatar_media_id||null}).abortSignal(deadline).retry(false);
    if(demoWriteBlocked(result.error))return {status:"error",message:DEMO_SAVE_MESSAGE,values};
    if(["PGRST202","42883"].includes(result.error?.code??""))return {status:"error",message:"外观保存服务尚未准备好，请先完成第七阶段数据库更新。",values};
    if(["PT409","40001"].includes(result.error?.code??""))return {status:"error",message:"网站资料已被修改。选项保留，请先核对最新版本。",values};
    if(deadline.aborted)return {status:"error",message:"等待保存结果超时，尚未确认。请先在新窗口核对，避免重复提交。",values};
    if(result.error||!result.data)return {status:"error",message:"保存结果尚未确认，请核对资料和选中的照片。",values};
  }catch{return {status:"error",message:"连接中断，保存结果尚未确认。请先在新窗口核对。",values};}
  revalidatePath("/","layout");redirect("/settings/appearance?notice=saved");
}
