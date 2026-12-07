import "server-only";
import type { Album } from "@/types/database";
import type { LoadResult, PrivateContext } from "@/features/shared/private-data";
import { readCursor, cursorFilter, writeCursor, PAGE_SIZE } from "@/features/shared/pagination";

export async function loadAlbums(context: PrivateContext, options: { view?: string; cursor?: string } = {}) {
  try {
    let query = context.client.from("albums").select("*").eq("user_id", context.user.id)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(PAGE_SIZE + 1);
    query = options.view === "trash" ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
    const cursor = readCursor(options.cursor);
    if (cursor) query = query.or(cursorFilter(cursor));
    const { data, error } = await query;
    if (error) return { data: { items: [] as Album[], next: null }, error: "暂时无法读取相册，请稍后重试。" };
    const rows = data ?? [];
    const items = rows.slice(0, PAGE_SIZE);
    return { data: { items, next: rows.length > PAGE_SIZE ? writeCursor(items[items.length - 1]) : null }, error: null };
  } catch { return { data: { items: [] as Album[], next: null }, error: "相册服务暂时无法连接，请稍后重试。" }; }
}

export async function loadAlbum(context: PrivateContext, id: string, includeDeleted = false): Promise<LoadResult<Album | null>> {
  try {
    let query = context.client.from("albums").select("*").eq("user_id", context.user.id).eq("id", id);
    if (!includeDeleted) query = query.is("deleted_at", null);
    const { data, error } = await query.maybeSingle();
    return { data: error ? null : data, error: error ? "暂时无法读取这个相册，请稍后重试。" : null };
  } catch { return { data: null, error: "相册服务暂时无法连接，请稍后重试。" }; }
}

export async function albumChoices(context: PrivateContext): Promise<LoadResult<Pick<Album, "id" | "name">[]>> {
  try {
    const rows: Pick<Album, "id" | "name">[] = [];
    let cursor: string | null = null;
    while (true) {
      let query = context.client.from("albums").select("id,name").eq("user_id", context.user.id).is("deleted_at", null).order("id").limit(500);
      if (cursor) query = query.gt("id", cursor);
      const { data, error } = await query;
      if (error) return { data: [], error: "相册选项未能加载，请刷新后编辑。" };
      rows.push(...(data ?? []));
      if (!data || data.length < 500) return { data: rows, error: null };
      cursor = data[data.length - 1].id;
    }
  } catch { return { data: [], error: "相册选项未能加载，请刷新后编辑。" }; }
}
