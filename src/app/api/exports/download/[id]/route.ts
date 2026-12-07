import { privateApiContext } from "@/features/shared/private-data";
import { PRIVATE_HEADERS, isSameOriginUpload, privateJson } from "@/features/media/http";
import { DOWNLOAD_UUID } from "@/features/archive/private-download-contract";
import { readPrivateDownloadPart, removePrivateDownload } from "@/features/archive/private-download-core";
import { downloadHash, privateDownloadStore } from "@/features/archive/private-download-store";
import { streamBytes } from "@/features/shared/stream-bytes";

export const runtime = "nodejs";
export const maxDuration = 60;
type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const context = await privateApiContext();
  if (!context) return privateJson({ message: "请先登录。" }, 401);
  if (request.headers.get("sec-fetch-site") === "cross-site" || (request.headers.has("origin") && !isSameOriginUpload(request))) return privateJson({ message: "请从本站页面下载。" }, 403);
  const { id } = await params, raw = new URL(request.url).searchParams.get("part");
  if (!DOWNLOAD_UUID.test(id) || raw === null || !/^(0|[1-9][0-9]?)$/.test(raw)) return privateJson({ message: "下载信息不正确。" }, 400);
  try {
    const bytes = await readPrivateDownloadPart(privateDownloadStore(), context.user.id, id, Number(raw), downloadHash);
    if (!bytes) return privateJson({ message: "下载已过期或不可访问，请重新生成备份。" }, 404);
    return new Response(streamBytes(bytes, request.signal), { headers: { ...PRIVATE_HEADERS, "Content-Type": "application/octet-stream", "Content-Length": String(bytes.length) } });
  } catch { return privateJson({ message: "备份片段读取未完成，请重新下载。" }, 503); }
}

export async function DELETE(request: Request, { params }: Params) {
  const context = await privateApiContext();
  if (!context) return privateJson({ message: "请先登录。" }, 401);
  if (!isSameOriginUpload(request)) return privateJson({ message: "请从本站页面操作。" }, 403);
  const { id } = await params;
  if (!DOWNLOAD_UUID.test(id)) return privateJson({ message: "下载信息不正确。" }, 400);
  try {
    const removed = await removePrivateDownload(privateDownloadStore(), context.user.id, id);
    return privateJson({ removed });
  } catch { return privateJson({ message: "临时备份清理稍后重试。" }, 503); }
}
