import { revalidatePath } from "next/cache";
import { privateApiContext } from "@/features/shared/private-data";
import { boundedJson, isSameOriginUpload, privateJson } from "@/features/media/http";
import { completeDirectUpload, directUploadFields, prepareDirectUpload } from "@/features/media/direct-upload";
import { InvalidMedia } from "@/features/media/file-inspection";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const context = await privateApiContext();
  if (!context) return privateJson({ message: "请先登录后再上传。" }, 401);
  if (!isSameOriginUpload(request)) return privateJson({ message: "请从本站页面上传。" }, 403);
  try {
    const fields = directUploadFields(await boundedJson(request));
    if (!fields) return privateJson({ message: "上传信息不正确，请重新选择支持的文件；单文件上限为 50 MiB。" }, 400);
    if (fields.stage === "prepare") {
      const prepared = await prepareDirectUpload(context, fields);
      return prepared ? privateJson(prepared, 201) : privateJson({ message: "暂时无法开始上传，请检查相册后重试。" }, 400);
    }
    const id = await completeDirectUpload(context, fields, AbortSignal.any([request.signal, AbortSignal.timeout(45000)]));
    for (const path of ["/", "/photos", "/albums", ...(fields.albumId ? [`/albums/${fields.albumId}`] : [])]) revalidatePath(path);
    return privateJson({ id, message: "已上传并保存。" }, 201);
  } catch (error) {
    if (error instanceof InvalidMedia) return privateJson({ message: error.message, uncertain: false }, 400);
    if (error instanceof Error && error.message === "MEDIA_REMOVED") return privateJson({ message: "这份上传记录已被移除，请先到已移除列表核对。", uncertain: false }, 409);
    const tooLarge = error instanceof Error && error.message === "TOO_LARGE";
    return privateJson({ message: tooLarge ? "上传信息过大，请重新选择文件。" : "本次上传尚未确认保存，请先刷新相册核对；重试会继续核对同一文件。", uncertain: !tooLarge }, tooLarge ? 413 : 503);
  }
}
