import { privateApiContext } from "@/features/shared/private-data";
import { loadMedia } from "@/features/media/service";
import { privateJson } from "@/features/media/http";
export async function GET(request:Request){
  const context=await privateApiContext();if(!context)return privateJson({message:"请先登录。"},401);
  const result=await loadMedia(context,{cursor:new URL(request.url).searchParams.get("cursor")??undefined});
  if(result.error)return privateJson({message:result.error},503);
  return privateJson({items:result.data.items.map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type})),next:result.data.next});
}
