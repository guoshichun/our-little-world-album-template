import { validUuid } from "@/features/shared/forms";

export const CONTENT_KINDS = {
  albums: { label: "相册", base: "/albums" },
  media: { label: "照片与视频", base: "/photos" },
  memories: { label: "回忆", base: "/memories" },
  letters: { label: "情书", base: "/letters" },
  diary_entries: { label: "日记", base: "/diary" },
  anniversaries: { label: "纪念日", base: "/anniversaries" },
  wishes: { label: "愿望", base: "/wishes" },
  trips: { label: "旅行", base: "/trips" },
  songs: { label: "音乐", base: "/music" },
} as const;
export type ContentKind = keyof typeof CONTENT_KINDS;
export type BrowseRow = { kind: ContentKind; id: string; title: string; excerpt: string; sort_at: string; revision: string; deleted_at: string | null; restorable: boolean };
export type ArchiveCursor = { at: string; kind: ContentKind; id: string };
export type ArchiveSearch = { q?: string; kind?: string; cursor?: string };
export function isContentKind(value: string): value is ContentKind { return Object.hasOwn(CONTENT_KINDS, value); }
export function contentHref(row: Pick<BrowseRow, "kind" | "id">) {
  const base = CONTENT_KINDS[row.kind].base;
  return base + "/" + row.id + (["memories", "anniversaries"].includes(row.kind) ? "/edit" : "");
}
export function archiveCursor(row: BrowseRow) {
  return Buffer.from(JSON.stringify({ at: row.sort_at, kind: row.kind, id: row.id })).toString("base64url");
}
export function parseArchiveSearch(input: ArchiveSearch) {
  if ((input.q !== undefined && typeof input.q !== "string") || (input.kind !== undefined && typeof input.kind !== "string") || (input.cursor !== undefined && typeof input.cursor !== "string")) return { error: "搜索参数无效，请重新搜索。" } as const;
  const q = (input.q ?? "").trim(), kind = input.kind ?? "";
  if (q.length > 100 || (kind && !isContentKind(kind))) return { error: "搜索最多 100 个字，请选择有效的内容类型。" } as const;
  let cursor: ArchiveCursor | null = null;
  if (input.cursor) {
    try {
      if (input.cursor.length > 400) throw new Error();
      const value = JSON.parse(Buffer.from(input.cursor, "base64url").toString("utf8"));
      if (typeof value.at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value.at) || !Number.isFinite(Date.parse(value.at)) || !isContentKind(value.kind) || !validUuid(value.id)) throw new Error();
      cursor = { at: value.at, kind: value.kind, id: value.id };
    } catch { return { error: "分页位置已失效，请回到第一页。" } as const; }
  }
  return { q, kind, cursor, error: null } as const;
}
