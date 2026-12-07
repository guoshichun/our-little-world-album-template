import { privateApiContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { loadMediaItem } from "@/features/media/service";
import { PRIVATE_BUCKET, SUPPORTED_MIME, type SupportedMime } from "@/features/media/constants";
import { PRIVATE_HEADERS, privateJson } from "@/features/media/http";
import { assertDemoIsolation, demoMode } from "@/lib/server/demo-mode.mjs";
import { placeholderSvg } from "@/features/demo/placeholder-svg.mjs";

export const runtime = "nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
  assertDemoIsolation(process.env);
  const context=await privateApiContext();
  if(!context)return privateJson({message:"请先登录。"},401);
  const {id}=await params;
  if(!validUuid(id))return privateJson({message:"文件不存在或不可访问。"},404);
  const result=await loadMediaItem(context,id);
  if(result.error)return privateJson({message:"暂时无法读取文件。"},503);
  if(!result.data)return privateJson({message:"文件不存在或不可访问。"},404);
  const media=result.data,url=new URL(request.url);
  const thumbnail=url.searchParams.get("variant")==="thumbnail"&&!!media.thumbnail_path;
  const objectPath=thumbnail?media.thumbnail_path!:media.storage_path;
  if(!objectPath.startsWith(`${context.user.id}/${id}/`)||!Object.hasOwn(SUPPORTED_MIME,media.mime_type))return privateJson({message:"文件不可访问。"},404);
  const range=request.headers.get("range");
  if(range&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(range))return privateJson({message:"文件请求范围不正确。"},416);
  if(demoMode(process.env)){
    const headers=new Headers(PRIVATE_HEADERS);
    headers.set("Content-Type","image/svg+xml; charset=utf-8");
    headers.set("Content-Disposition",`inline; filename="${id}.svg"`);
    return new Response(placeholderSvg(id, media.caption),{headers});
  }
  try{
    const signed=await context.client.storage.from(PRIVATE_BUCKET).createSignedUrl(objectPath,60);
    if(signed.error||!signed.data)return privateJson({message:"暂时无法读取文件。"},503);
    // The short-lived URL stays server-side; each browser request is authorized again.
    const upstream=await fetch(signed.data.signedUrl,{cache:"no-store",redirect:"error",headers:range?{Range:range}:{},signal:request.signal});
    if(!upstream.ok&&upstream.status!==206){await upstream.body?.cancel();return privateJson({message:"暂时无法读取文件。"},upstream.status===416?416:503);}
    const headers=new Headers(PRIVATE_HEADERS);
    headers.set("Content-Type",thumbnail?"image/webp":media.mime_type);
    headers.set("Content-Disposition",`${url.searchParams.get("download")==="1"?"attachment":"inline"}; filename="${id}.${thumbnail?"webp":SUPPORTED_MIME[media.mime_type as SupportedMime]}"`);
    for(const header of ["content-length","content-range","accept-ranges"]) {const value=upstream.headers.get(header);if(value)headers.set(header,value);}
    return new Response(upstream.body,{status:upstream.status,headers});
  }catch{return privateJson({message:"文件连接暂时中断，请重试。"},503);}
}
