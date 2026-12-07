export const EXPORT_TABLES = ["site_settings", "albums", "media", "memories", "memory_media", "diary_entries", "diary_media", "diary_tags", "letters", "anniversaries", "wishes", "trips", "trip_photos", "songs"] as const;
export type ExportTable = typeof EXPORT_TABLES[number];
export type ArchiveRecord = Record<string, unknown> & { id: string; user_id: string };
export type DataArchive = { format: "our-little-world"; version: 1; exported_at: string; owner_id: string; tables: Record<ExportTable, ArchiveRecord[]> };
export type MediaFile = { media_id: string; path: string; variant: "original" | "thumbnail"; expected_bytes: number | null; mime_type: string; deleted_at: string | null };
export type MediaManifest = { format: "our-little-world-media"; version: 1; exported_at: string; bucket: "private-media"; files: MediaFile[] };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function validArchivePath(path: unknown, owner: string, mediaId: string): path is string {
  return typeof path === "string" && uuid.test(owner) && uuid.test(mediaId) && path.startsWith(`${owner}/${mediaId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(path);
}
export function validateDataArchive(value: unknown, owner: string): DataArchive {
  if (!value || typeof value !== "object") throw new Error("INVALID_ARCHIVE");
  const archive = value as DataArchive;
  if (archive.format !== "our-little-world" || archive.version !== 1 || archive.owner_id !== owner || !uuid.test(owner) || typeof archive.exported_at !== "string" || !Number.isFinite(Date.parse(archive.exported_at)) || !archive.tables || Object.keys(archive.tables).length !== EXPORT_TABLES.length) throw new Error("INVALID_ARCHIVE");
  let count = 0;
  for (const table of EXPORT_TABLES) {
    const rows = archive.tables[table];
    if (!Array.isArray(rows)) throw new Error("INVALID_ARCHIVE");
    const ids = new Set<string>();
    for (const row of rows) {
      if (!row || row.user_id !== owner || typeof row.id !== "string" || !uuid.test(row.id) || ids.has(row.id)) throw new Error("INVALID_ARCHIVE");
      ids.add(row.id);
    }
    count += rows.length;
  }
  if (count > 25000) throw new Error("ARCHIVE_TOO_LARGE");
  return archive;
}
export function mediaManifest(archive: DataArchive): MediaManifest {
  const files: MediaFile[] = [], paths = new Set<string>();
  for (const row of archive.tables.media) {
    if (typeof row.mime_type !== "string" || !Number.isSafeInteger(row.byte_size) || (row.byte_size as number) < 1 || (row.byte_size as number) > 52428800 || (row.deleted_at !== null && (typeof row.deleted_at !== "string" || !Number.isFinite(Date.parse(row.deleted_at))))) throw new Error("INVALID_MEDIA");
    for (const variant of ["original", "thumbnail"] as const) {
      const path = row[variant === "original" ? "storage_path" : "thumbnail_path"];
      if (variant === "thumbnail" && path === null) continue;
      if (!validArchivePath(path, archive.owner_id, row.id) || paths.has(path)) throw new Error("INVALID_MEDIA_PATH");
      paths.add(path);
      files.push({ media_id: row.id, path, variant, expected_bytes: variant === "original" ? row.byte_size as number : null, mime_type: variant === "original" ? row.mime_type : "image/webp", deleted_at: row.deleted_at as string | null });
    }
  }
  return { format: "our-little-world-media", version: 1, exported_at: archive.exported_at, bucket: "private-media", files };
}
