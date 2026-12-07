import "server-only";
import type { PrivateContext, LoadResult } from "@/features/shared/private-data";
import { parseArchiveSearch, archiveCursor, type ArchiveSearch, type BrowseRow } from "./model";

export async function browseArchive(context: PrivateContext, input: ArchiveSearch, trash = false): Promise<LoadResult<{ items: BrowseRow[]; next: string | null }>> {
  const empty = { items: [], next: null }, parsed = parseArchiveSearch(input);
  if (parsed.error) return { data: empty, error: parsed.error };
  if (!trash && !parsed.q) return { data: empty, error: null };
  try {
    const { data, error } = await context.client.rpc("browse_private", {
      p_query: parsed.q, p_kind: parsed.kind, p_trash: trash,
      p_cursor_at: parsed.cursor?.at ?? null, p_cursor_kind: parsed.cursor?.kind ?? null,
      p_cursor_id: parsed.cursor?.id ?? null, p_limit: 25,
    }).abortSignal(AbortSignal.timeout(15000));
    if (error) return { data: empty, error: ["PGRST202", "42883"].includes(error.code) ? "请先完成第八阶段数据库更新，再使用搜索与回收站。" : "暂时无法读取内容，请稍后刷新。" };
    const rows = data ?? [], items = rows.slice(0, 24);
    return { data: { items, next: rows.length > 24 ? archiveCursor(items[23]) : null }, error: null };
  } catch { return { data: empty, error: "连接暂时中断，请稍后刷新。" }; }
}
