import { validUuid } from "./forms";
import { parseCalendarDate } from "@/lib/dates";
export const PAGE_SIZE = 24;
export type Cursor = { date: string; id: string };
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/;
export function readCursor(value?: string, calendarDate = false): Cursor | null {
  if (!value || value.length > 240) return null;
  try {
    const cursor = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    const validDate = typeof cursor.date === "string" && (calendarDate ? !!parseCalendarDate(cursor.date) : timestamp.test(cursor.date) && Number.isFinite(Date.parse(cursor.date)));
    return validDate && typeof cursor.id === "string" && validUuid(cursor.id) ? cursor : null;
  } catch { return null; }
}
export function writeCursor(row: { created_at: string; id: string }) {
  return Buffer.from(JSON.stringify({ date: row.created_at, id: row.id })).toString("base64url");
}
export function cursorFilter(cursor: Cursor, column: "created_at" | "happened_on" | "written_on" | "started_on" = "created_at") {
  return `${column}.lt.${cursor.date},and(${column}.eq.${cursor.date},id.lt.${cursor.id})`;
}
