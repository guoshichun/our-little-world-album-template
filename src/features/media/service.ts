import "server-only";
import type { Media } from "@/types/database";
import type { LoadResult, PrivateContext } from "@/features/shared/private-data";
import { PAGE_SIZE, readCursor, writeCursor, cursorFilter } from "@/features/shared/pagination";

export type MediaPage = { items: Media[]; next: string | null };
export type MediaOptions = { albumId?: string; view?: string; cursor?: string; limit?: number };
export async function loadMedia(context: PrivateContext, options: MediaOptions = {}): Promise<LoadResult<MediaPage>> {
  const empty = { items: [], next: null };
  try {
    const limit = options.limit ?? PAGE_SIZE;
    let query = context.client.from("media").select("*").eq("user_id", context.user.id)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit + 1);
    query = options.view === "trash" ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
    if (options.view === "favorites") query = query.eq("is_favorite", true);
    if (options.albumId) query = query.eq("album_id", options.albumId);
    const cursor = readCursor(options.cursor);
    if (cursor) query = query.or(cursorFilter(cursor));
    const { data, error } = await query;
    if (error) return { data: empty, error: "暂时无法读取照片和视频，请稍后刷新。" };
    const rows = data ?? [];
    const items = rows.slice(0, limit);
    return { data: { items, next: rows.length > limit ? writeCursor(items[items.length - 1]) : null }, error: null };
  } catch { return { data: empty, error: "媒体服务暂时无法连接，请稍后重试。" }; }
}

export async function loadMediaItem(context: PrivateContext, id: string, includeDeleted = false): Promise<LoadResult<Media | null>> {
  try {
    let query = context.client.from("media").select("*").eq("user_id", context.user.id).eq("id", id);
    if (!includeDeleted) query = query.is("deleted_at", null);
    const { data, error } = await query.maybeSingle();
    return { data: error ? null : data, error: error ? "暂时无法读取这份回忆，请稍后重试。" : null };
  } catch { return { data: null, error: "媒体服务暂时无法连接，请稍后重试。" }; }
}

export async function loadMediaByIds(context: PrivateContext, ids: string[]) {
  if (!ids.length) return { data: [] as Media[], error: null };
  try {
    const items: Media[] = [];
    for (let index = 0; index < ids.length; index += 100) {
      const { data, error } = await context.client.from("media").select("*").eq("user_id", context.user.id).in("id", ids.slice(index,index+100)).is("deleted_at", null);
      if (error) return { data: [], error: "部分关联照片暂时未能加载。" };
      items.push(...(data??[]));
    }
    return { data: items, error: null };
  } catch { return { data: [] as Media[], error: "部分关联照片暂时未能加载。" }; }
}
