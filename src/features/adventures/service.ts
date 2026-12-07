import "server-only";
import type {Wish,Trip,TripPhoto} from "@/types/database";
import type {LoadResult,PrivateContext} from "@/features/shared/private-data";
import {PAGE_SIZE,readCursor,writeCursor,cursorFilter} from "@/features/shared/pagination";
import {WISH_STATUSES,type AdventureKind} from "./validation";

export type AdventureSearch={view?:string;category?:string;cursor?:string;notice?:string};
export async function loadWishes(context:PrivateContext,options:AdventureSearch={}):Promise<LoadResult<{items:Wish[];next:string|null}>>{
  const empty={items:[],next:null};
  if((options.category?.length??0)>80)return {data:empty,error:"分类最多 80 个字。"};
  try{
    let query=context.client.from("wishes").select("*").eq("user_id",context.user.id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(PAGE_SIZE+1);
    query=options.view==="trash"?query.not("deleted_at","is",null):query.is("deleted_at",null);
    if(options.view&&Object.hasOwn(WISH_STATUSES,options.view))query=query.eq("status",options.view as Wish["status"]);
    if(options.category?.trim())query=query.eq("category",options.category.trim());
    const cursor=readCursor(options.cursor);if(cursor)query=query.or(cursorFilter(cursor));
    const {data,error}=await query.abortSignal(AbortSignal.timeout(15000));
    if(error)return {data:empty,error:"愿望暂时未能读取，请稍后刷新。"};
    const rows=data??[],items=rows.slice(0,PAGE_SIZE);
    return {data:{items,next:rows.length>PAGE_SIZE?writeCursor(items[items.length-1]):null},error:null};
  }catch{return {data:empty,error:"愿望服务暂时无法连接，请稍后重试。"};}
}
export async function loadTrips(context:PrivateContext,options:AdventureSearch={}):Promise<LoadResult<{items:Trip[];next:string|null}>>{
  const empty={items:[],next:null};
  try{
    let query=context.client.from("trips").select("*").eq("user_id",context.user.id).order("started_on",{ascending:false}).order("id",{ascending:false}).limit(PAGE_SIZE+1);
    query=options.view==="trash"?query.not("deleted_at","is",null):query.is("deleted_at",null);
    const cursor=readCursor(options.cursor,true);if(cursor)query=query.or(cursorFilter(cursor,"started_on"));
    const {data,error}=await query.abortSignal(AbortSignal.timeout(15000));
    if(error)return {data:empty,error:"旅行暂时未能读取，请稍后刷新。"};
    const rows=data??[],items=rows.slice(0,PAGE_SIZE),last=items[items.length-1];
    return {data:{items,next:rows.length>PAGE_SIZE?writeCursor({created_at:last.started_on,id:last.id}):null},error:null};
  }catch{return {data:empty,error:"旅行服务暂时无法连接，请稍后重试。"};}
}
export async function loadAdventure(context:PrivateContext,kind:"wish",id:string):Promise<LoadResult<Wish|null>>;
export async function loadAdventure(context:PrivateContext,kind:"trip",id:string):Promise<LoadResult<Trip|null>>;
export async function loadAdventure(context:PrivateContext,kind:AdventureKind,id:string):Promise<LoadResult<Wish|Trip|null>>;
export async function loadAdventure(context:PrivateContext,kind:AdventureKind,id:string):Promise<LoadResult<Wish|Trip|null>>{
  try{
    const {data,error}=await context.client.from(kind==="wish"?"wishes":"trips").select("*").eq("user_id",context.user.id).eq("id",id).is("deleted_at",null).abortSignal(AbortSignal.timeout(15000)).maybeSingle();
    return {data:error?null:data,error:error?"这条记录暂时未能加载。":null};
  }catch{return {data:null,error:"这条记录暂时未能加载，请稍后重试。"};}
}
export async function tripPhotos(context:PrivateContext,ids:string[],coversOnly=false):Promise<LoadResult<TripPhoto[]>>{
  if(!ids.length)return {data:[],error:null};
  try{
    let query=context.client.from("trip_photos").select("*").eq("user_id",context.user.id).in("trip_id",ids).is("deleted_at",null).order("sort_order").order("id");
    if(coversOnly)query=query.eq("sort_order",0);
    const {data,error}=await query.abortSignal(AbortSignal.timeout(15000));
    return {data:error?[]:data??[],error:error?"旅行照片关联暂时未能加载。":null};
  }catch{return {data:[],error:"旅行照片关联暂时未能加载。"};}
}
