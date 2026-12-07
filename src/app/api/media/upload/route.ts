import { revalidatePath } from "next/cache";
import { privateApiContext } from "@/features/shared/private-data";
import { boundedMultipart, isSameOriginUpload, privateJson } from "@/features/media/http";
import { validateUploadMetadata, validateBrowserFile } from "@/features/media/validation";
import { storeMedia } from "@/features/media/upload-service";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const context = await privateApiContext();
  if (!context) return privateJson({message:"请先登录后再上传。"},401);
  if (!isSameOriginUpload(request)) return privateJson({message:"请从本站页面上传。"},403);
  try {
    const form = await boundedMultipart(request);
    const file = form.get("file");
    if (!(file instanceof File)) return privateJson({message:"请选择要上传的文件。"},400);
    const fileError = validateBrowserFile(file);
    if (fileError) return privateJson({message:fileError},400);
    const fields = validateUploadMetadata(form);
    if (fields.error || fields.albumId === undefined) return privateJson({message:fields.error ?? "上传信息不正确。"},400);
    const result = await storeMedia(context,{bytes:Buffer.from(await file.arrayBuffer()),declaredMime:file.type,albumId:fields.albumId,caption:fields.caption!,takenOn:fields.takenOn!});
    if (!result.ok) return privateJson({message:result.message,uncertain:result.uncertain ?? false},result.uncertain?503:400);
    for (const path of ["/","/photos","/albums",...(fields.albumId?[`/albums/${fields.albumId}`]:[])]) revalidatePath(path);
    return privateJson({id:result.id,message:"已上传并保存。"},201);
  } catch(error) {
    const tooLarge = error instanceof Error && error.message === "TOO_LARGE";
    return privateJson({message:tooLarge?"文件过大，单文件上限为 50 MiB。":"这次上传尚未确认完成，请刷新核对后重试。",uncertain:!tooLarge},tooLarge?413:400);
  }
}
