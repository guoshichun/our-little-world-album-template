import "server-only";
import type {Song} from "@/types/database";
import type {LoadResult,PrivateContext} from "@/features/shared/private-data";
import {PAGE_SIZE,readCursor,writeCursor,cursorFilter} from "@/features/shared/pagination";
export type MusicSearch={view?:string;playlist?:string;cursor?:string;notice?:string};
export async function loadSongs(context:PrivateContext,options:MusicSearch={}):Promise<LoadResult<{items:Song[];next:string|null}>>{
  const empty={items:[],next:null};
  if((options.playlist?.length??0)>100)return {data:empty,error:"歌单名称最多 100 个字。"};
  try{
    let query=context.client.from("songs").select("*").eq("user_id",context.user.id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(PAGE_SIZE+1);
    query=options.view==="trash"?query.not("deleted_at","is",null):query.is("deleted_at",null);
    if(options.playlist?.trim())query=query.eq("playlist",options.playlist.trim());
    const cursor=readCursor(options.cursor);if(cursor)query=query.or(cursorFilter(cursor));
    const {data,error}=await query.abortSignal(AbortSignal.timeout(15000));
    if(error)return {data:empty,error:"音乐资料暂时未能读取，请稍后刷新。"};
    const rows=data??[],items=rows.slice(0,PAGE_SIZE);return {data:{items,next:rows.length>PAGE_SIZE?writeCursor(items[items.length-1]):null},error:null};
  }catch{return {data:empty,error:"音乐服务暂时无法连接，请稍后重试。"};}
}
export async function loadSong(context:PrivateContext,id:string):Promise<LoadResult<Song|null>>{
  try{const {data,error}=await context.client.from("songs").select("*").eq("user_id",context.user.id).eq("id",id).is("deleted_at",null).abortSignal(AbortSignal.timeout(15000)).maybeSingle();return {data:error?null:data,error:error?"这首歌的资料暂时未能读取。":null};}
  catch{return {data:null,error:"音乐服务暂时无法连接，请稍后重试。"};}
}
