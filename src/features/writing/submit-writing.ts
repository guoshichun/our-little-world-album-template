import { unstable_rethrow } from "next/navigation";
import type { FormState } from "@/features/shared/forms";
import { validateWriting, type WritingKind } from "./validation";

export async function submitWritingDraft(
  save:(state:FormState,form:FormData)=>Promise<FormState>, previous:FormState,
  form:FormData, kind:WritingKind,
):Promise<FormState>{
  try{return await save(previous,form);}
  catch(error){
    unstable_rethrow(error);
    return {status:"error",message:"连接中断，保存结果尚未确认。请先在列表核对，避免重复提交。",values:validateWriting(form,kind).values};
  }
}
