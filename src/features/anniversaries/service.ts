import "server-only";
import type { Anniversary } from "@/types/database";
import type { LoadResult, PrivateContext } from "@/features/shared/private-data";

export async function loadAnniversaries({ client, user }: PrivateContext): Promise<LoadResult<Anniversary[]>> {
  try {
    const entries: Anniversary[] = [];
    let cursor: string | null = null;
    // Read stable UUID pages so the API's default row cap cannot silently hide an upcoming date.
    while (true) {
      let query = client.from("anniversaries").select("*").eq("user_id", user.id)
        .is("deleted_at", null).order("id", { ascending: true }).limit(500);
      if (cursor) query = query.gt("id", cursor);
      const { data, error } = await query;
      if (error) return { data: [], error: "暂时无法读取纪念日，请稍后刷新重试。" };
      const page = data ?? [];
      entries.push(...page);
      if (page.length < 500) return { data: entries, error: null };
      cursor = page[page.length - 1].id;
    }
  } catch { return { data: [], error: "暂时无法连接纪念日服务，请稍后刷新重试。" }; }
}

export async function loadAnniversary(context: PrivateContext, id: string): Promise<LoadResult<Anniversary | null>> {
  try {
    const { data, error } = await context.client.from("anniversaries").select("*")
      .eq("user_id", context.user.id).eq("id", id).is("deleted_at", null).maybeSingle();
    return error ? { data: null, error: "暂时无法读取这个纪念日，请稍后重试。" } : { data, error: null };
  } catch { return { data: null, error: "连接暂时中断，请稍后重试。" }; }
}
