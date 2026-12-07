import type { Anniversary } from "@/types/database";

export const DEFAULT_TIMEZONE = "Asia/Shanghai";
const DAY = 86_400_000;

export function parseCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? { year, month, day } : null;
}

export function isValidTimezone(value: string) {
  if (!value || value.length > 64) return false;
  try { new Intl.DateTimeFormat("zh-CN", { timeZone: value }).format(0); return true; }
  catch { return false; }
}

export function todayInTimezone(timezone = DEFAULT_TIMEZONE, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: isValidTimezone(timezone) ? timezone : DEFAULT_TIMEZONE,
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (name: string) => parts.find(value => value.type === name)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function ordinal(value: string) {
  const parts = parseCalendarDate(value);
  if (!parts) throw new Error("Invalid calendar date");
  return Date.UTC(parts.year, parts.month - 1, parts.day) / DAY;
}

export function daysTogether(start: string | null, today: string) {
  if (!start || !parseCalendarDate(start) || start > today) return null;
  return ordinal(today) - ordinal(start) + 1;
}

export function formatCalendarDate(value: string) {
  const parts = parseCalendarDate(value);
  return parts ? `${parts.year}年${parts.month}月${parts.day}日` : "日期待设置";
}

export function occurrenceFor(entry: Pick<Anniversary, "event_date" | "repeat_rule">, today: string) {
  const event = parseCalendarDate(entry.event_date);
  const current = parseCalendarDate(today);
  if (!event || !current) return null;
  if (entry.repeat_rule === "none") {
    return entry.event_date >= today ? { date: entry.event_date, days: ordinal(entry.event_date) - ordinal(today) } : null;
  }
  function inYear(year: number) {
    // The first occurrence never predates the original event. Feb 29 maps to Feb 28 in common years.
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const day = event!.month === 2 && event!.day === 29 && !leap ? 28 : event!.day;
    return `${year}-${String(event!.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  let year = Math.max(current.year, event.year);
  let date = inYear(year);
  if (date < today) date = inYear(++year);
  if (!parseCalendarDate(date)) return null;
  return { date, days: ordinal(date) - ordinal(today) };
}

export function sortedAnniversaries(entries: Anniversary[], today: string) {
  return entries.filter(entry => !entry.deleted_at).map(entry => ({ ...entry, occurrence: occurrenceFor(entry, today) }))
    .sort((a, b) => {
      if (a.occurrence && b.occurrence) return a.occurrence.date.localeCompare(b.occurrence.date) || a.id.localeCompare(b.id);
      if (a.occurrence) return -1;
      if (b.occurrence) return 1;
      return b.event_date.localeCompare(a.event_date) || a.id.localeCompare(b.id);
    });
}
