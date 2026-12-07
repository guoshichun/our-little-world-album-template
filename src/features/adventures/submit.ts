import {unstable_rethrow} from "next/navigation";
import type {FormState} from "@/features/shared/forms";
import {validateAdventure,type AdventureKind} from "./validation";

export async function submitAdventure(save:(state:FormState,form:FormData)=>Promise<FormState>,previous:FormState,form:FormData,kind?:AdventureKind):Promise<FormState>{
  try{return await save(previous,form);}
  catch(error){
    unstable_rethrow(error);
    return {status:"error",message:"连接中断，操作结果尚未确认。请在新窗口核对列表，避免重复提交。",...(kind?{values:validateAdventure(form,kind).values}:{})};
  }
}
