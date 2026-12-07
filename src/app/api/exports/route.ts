import { privateApiContext } from "@/features/shared/private-data";
import { PRIVATE_HEADERS, privateJson, isSameOriginUpload } from "@/features/media/http";
import { loadDataArchive, archiveDocument, mediaBackup } from "@/features/archive/export-service";
import { mediaManifest } from "@/features/archive/export-model";
import { streamBytes } from "@/features/shared/stream-bytes";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const context = await privateApiContext();
  if (!context) return privateJson({ message: "请先登录。" }, 401);
  if (!isSameOriginUpload(request)) return privateJson({ message: "请从本站页面发起导出。" }, 403);
  const kind = new URL(request.url).searchParams.get("kind") ?? "data";
  if (!["data", "manifest", "media"].includes(kind)) return privateJson({ message: "请选择有效的导出类型。" }, 400);
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(kind === "media" ? 55000 : 15000)]);
    const archive = await loadDataArchive(context, signal), stamp = new Date().toISOString().slice(0, 10);
    const headers = new Headers(PRIVATE_HEADERS);
    if (kind === "media") {
      const bytes = await mediaBackup(context, archive, signal);
      if (bytes.length > 16 * 1024 * 1024) {
        const { savePrivateDownload } = await import("@/features/archive/private-download-store");
        return privateJson(await savePrivateDownload(context.user.id, bytes, `our-little-world-media-${stamp}.zip`, "application/zip"), 202);
      }
      headers.set("Content-Type", "application/zip"); headers.set("Content-Disposition", `attachment; filename="our-little-world-media-${stamp}.zip"`);
      return new Response(streamBytes(new Uint8Array(bytes), request.signal), { headers });
    }
    const text = JSON.stringify(kind === "manifest" ? mediaManifest(archive) : archiveDocument(archive));
    if (Buffer.byteLength(text) > 25165824) throw new Error("ARCHIVE_TOO_LARGE");
    if (Buffer.byteLength(text) > 16 * 1024 * 1024) {
      const { savePrivateDownload } = await import("@/features/archive/private-download-store");
      return privateJson(await savePrivateDownload(context.user.id, new TextEncoder().encode(text), `our-little-world-${kind}-${stamp}.json`, "application/json; charset=utf-8"), 202);
    }
    headers.set("Content-Type", "application/json; charset=utf-8"); headers.set("Content-Disposition", `attachment; filename="our-little-world-${kind}-${stamp}.json"`);
    return new Response(streamBytes(new TextEncoder().encode(text), request.signal), { headers });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const message = code === "DEMO" ? "本地演示不会导出。这些内容是虚构的，也没有连接数据库。" : code === "MIGRATION_REQUIRED" ? "请先完成第八阶段数据库更新。" : code === "ARCHIVE_TOO_LARGE" ? "超出单次导出上限，请按备份说明分别备份数据库和 Storage。" : code === "MEDIA_UNAVAILABLE" ? "部分媒体未能完整读取，本次未生成备份。请检查文件后重试。" : "导出未完成，请稍后重试；本次不会修改资料。";
    return privateJson({ message }, code === "ARCHIVE_TOO_LARGE" ? 413 : 503);
  }
}
