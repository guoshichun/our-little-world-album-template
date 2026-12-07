import "server-only";
import type { DiaryEntry, DiaryMedia, DiaryTag, Letter } from "@/types/database";
import type { LoadResult,PrivateContext } from "@/features/shared/private-data";
import { PAGE_SIZE,readCursor,writeCursor,cursorFilter } from "@/features/shared/pagination";
import { parseCalendarDate } from "@/lib/dates";
import type { WritingKind } from "./validation";

export type WritingSearch={view?:string;q?:string;tag?:string;from?:string;to?:string;cursor?:string;notice?:string};
export type WritingItem={
  id:string;title:string;body:string;date:string;updated_at:string;deleted_at:string|null;
  cover_media_id:string|null;status:"draft"|"published";is_favorite:boolean;canEdit:boolean;
};
export type WritingPage={items:WritingItem[];next:string|null};
const letterItem=(row:Letter):WritingItem=>({id:row.id,title:row.title,body:row.body,date:row.written_on,updated_at:row.updated_at,deleted_at:row.deleted_at,cover_media_id:row.cover_media_id,status:row.status,is_favorite:row.is_favorite,canEdit:true});
const diaryItem=(row:DiaryEntry):WritingItem=>({
  id:row.id,title:row.title,body:row.body_json?.format==="olw-markdown-v1"&&typeof row.body_json.source==="string"?row.body_json.source:row.body_plain_text,
  date:row.entry_on,updated_at:row.updated_at,deleted_at:row.deleted_at,cover_media_id:null,status:"published",is_favorite:false,
  canEdit:!row.body_json||Object.keys(row.body_json).length===0||(row.body_json.format==="olw-markdown-v1"&&typeof row.body_json.source==="string"),
});
export function filterError(query:WritingSearch){
  if((query.q&&typeof query.q!=="string")||(query.tag&&typeof query.tag!=="string")||(query.q?.length??0)>100||(query.tag?.length??0)>40)return "关键词最多 100 个字，标签最多 40 个字。";
  if((query.from&&!parseCalendarDate(query.from))||(query.to&&!parseCalendarDate(query.to)))return "请选择有效的起止日期。";
  if(query.from&&query.to&&query.from>query.to)return "开始日期不能晚于结束日期。";
  return null;
}
export async function loadWritingList(context:PrivateContext,kind:WritingKind,options:WritingSearch={}):Promise<LoadResult<WritingPage>>{
  const empty={items:[],next:null},invalid=filterError(options);
  if(invalid)return {data:empty,error:invalid};
  const cursor=readCursor(typeof options.cursor==="string"?options.cursor:undefined,true);
  try{
    if(kind==="letter"){
      let query=context.client.from("letters").select("*").eq("user_id",context.user.id).order("written_on",{ascending:false}).order("id",{ascending:false}).limit(PAGE_SIZE+1);
      query=options.view==="trash"?query.not("deleted_at","is",null):query.is("deleted_at",null);
      if(options.view==="drafts")query=query.eq("status","draft");
      if(options.view==="favorites")query=query.eq("is_favorite",true);
      if(cursor)query=query.or(cursorFilter(cursor,"written_on"));
      const {data,error}=await query;
      if(error)return {data:empty,error:"情书暂时未能读取，请稍后刷新。"};
      const rows=data??[],items=rows.slice(0,PAGE_SIZE).map(letterItem),last=items[items.length-1];
      return {data:{items,next:rows.length>PAGE_SIZE?writeCursor({created_at:last.date,id:last.id}):null},error:null};
    }
    const {data,error}=await context.client.rpc("list_diaries",{
      p_search:options.q?.trim()??"",p_tag:options.tag?.trim()??"",p_from:options.from||null,p_to:options.to||null,
      p_cursor_date:cursor?.date??null,p_cursor_id:cursor?.id??null,p_limit:PAGE_SIZE+1,p_trash:options.view==="trash",
    }).abortSignal(AbortSignal.timeout(15000)).retry(false);
    if(error)return {data:empty,error:["PGRST202","42883"].includes(error.code)?"日记服务尚未准备好，请先完成第五阶段数据库更新。":"日记暂时未能读取，请稍后刷新。"};
    const rows=data??[],items=rows.slice(0,PAGE_SIZE).map(diaryItem),last=items[items.length-1];
    return {data:{items,next:rows.length>PAGE_SIZE?writeCursor({created_at:last.date,id:last.id}):null},error:null};
  }catch{return {data:empty,error:"文字服务暂时无法连接，请稍后重试。"};}
}
export async function loadWriting(context:PrivateContext,kind:WritingKind,id:string):Promise<LoadResult<WritingItem|null>>{
  try{
    if(kind==="letter"){
      const {data,error}=await context.client.from("letters").select("*").eq("user_id",context.user.id).eq("id",id).is("deleted_at",null).maybeSingle();
      return {data:data?letterItem(data):null,error:error?"这封信暂时未能加载。":null};
    }
    const {data,error}=await context.client.from("diary_entries").select("*").eq("user_id",context.user.id).eq("id",id).is("deleted_at",null).maybeSingle();
    return {data:data?diaryItem(data):null,error:error?"这篇日记暂时未能加载。":null};
  }catch{return {data:null,error:"这篇文字暂时未能加载，请稍后重试。"};}
}
export async function diaryExtras(context:PrivateContext,ids:string[]):Promise<LoadResult<{links:DiaryMedia[];tags:DiaryTag[]}>>{
  if(!ids.length)return {data:{links:[],tags:[]},error:null};
  try{
    const [media,tags]=await Promise.all([
      context.client.from("diary_media").select("*").eq("user_id",context.user.id).in("diary_id",ids).is("deleted_at",null).order("sort_order"),
      context.client.from("diary_tags").select("*").eq("user_id",context.user.id).in("diary_id",ids).is("deleted_at",null).order("tag"),
    ]);
    return {data:{links:media.data??[],tags:tags.data??[]},error:media.error||tags.error?"关联照片或标签暂时未能加载。":null};
  }catch{return {data:{links:[],tags:[]},error:"关联照片或标签暂时未能加载。"};}
}
