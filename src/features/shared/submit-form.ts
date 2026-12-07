import {unstable_rethrow} from "next/navigation";
import type {FormState} from "./forms";
export async function submitForm(save:(state:FormState,form:FormData)=>Promise<FormState>,previous:FormState,form:FormData,capture:(form:FormData)=>Record<string,string>):Promise<FormState>{
  try{return await save(previous,form);}
  catch(error){unstable_rethrow(error);return {status:"error",message:"连接中断，保存结果尚未确认。请在新窗口核对，避免重复提交。",values:capture(form)};}
}
