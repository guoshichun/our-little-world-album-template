import "server-only";
import type { Memory, MemoryMedia } from "@/types/database";
import type { PrivateContext, LoadResult } from "@/features/shared/private-data";
import { PAGE_SIZE, readCursor, cursorFilter, writeCursor } from "@/features/shared/pagination";

export async function loadMemories(context: PrivateContext, options: { view?: string; cursor?: string; limit?: number } = {}) {
  try {
    const limit = options.limit ?? PAGE_SIZE;
    let query = context.client.from("memories").select("*").eq("user_id",context.user.id).order("happened_on",{ascending:false}).order("id",{ascending:false}).limit(limit+1);
    query = options.view === "trash" ? query.not("deleted_at","is",null) : query.is("deleted_at",null);
    const cursor=readCursor(options.cursor,true); if(cursor)query=query.or(cursorFilter(cursor,"happened_on"));
    const { data,error }=await query;
    if(error)return {data:{items:[] as Memory[],next:null},error:"暂时无法读取时间轴，请稍后重试。"};
    const rows=data??[],items=rows.slice(0,limit);
    const last = items[items.length - 1];
    return {data:{items,next:rows.length>limit?writeCursor({created_at:last.happened_on,id:last.id}):null},error:null};
  }catch{return {data:{items:[] as Memory[],next:null},error:"时间轴服务暂时无法连接，请稍后重试。"};}
}
export async function loadMemory(context:PrivateContext,id:string):Promise<LoadResult<Memory|null>>{
  try{const {data,error}=await context.client.from("memories").select("*").eq("user_id",context.user.id).eq("id",id).is("deleted_at",null).maybeSingle();return {data:error?null:data,error:error?"暂时无法读取这条回忆。":null};}
  catch{return {data:null,error:"暂时无法读取这条回忆。"};}
}
export async function memoryAttachments(context:PrivateContext,ids:string[]):Promise<LoadResult<MemoryMedia[]>>{
  if(!ids.length)return {data:[],error:null};
  try{const {data,error}=await context.client.from("memory_media").select("*").eq("user_id",context.user.id).in("memory_id",ids).is("deleted_at",null).order("sort_order");return {data:data??[],error:error?"关联照片暂时未能加载。":null};}
  catch{return {data:[],error:"关联照片暂时未能加载。"};}
}
