import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { Icon } from "@/components/ui/icon";
import { ReloadButton } from "@/components/ui/reload-button";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { loadAnniversaries } from "@/features/anniversaries/service";
import { ANNIVERSARY_KINDS } from "@/features/anniversaries/validation";
import { RemoveAnniversary } from "@/features/anniversaries/remove-button";
import { formatCalendarDate, sortedAnniversaries, todayInTimezone } from "@/lib/dates";

export const metadata: Metadata = { title: "纪念日" };
const notices: Record<string, string> = { created: "这个日子已珍藏。", updated: "纪念日已更新。", removed: "纪念日已从列表移除。" };

export default async function AnniversariesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await connection();
  const context = await privateContext();
  const [settings, anniversaries, query] = await Promise.all([loadSettings(context), loadAnniversaries(context), searchParams]);
  const profile = settingsValues(settings.data);
  const entries = sortedAnniversaries(anniversaries.data, todayInTimezone(profile.timezone));
  const notice = query.notice && Object.hasOwn(notices, query.notice) ? notices[query.notice] : null;
  return <AppShell authenticated active="/anniversaries" profile={profile}>
    <div className="page-heading"><div><span className="eyebrow">DAYS TO REMEMBER</span><h1 className="serif">值得记住的日子</h1><p>那些平凡的日期，因为你而变得特别。</p></div><Link href="/anniversaries/new" className="action-button"><Icon name="plus"/>添加纪念日</Link></div>
    {notice && <p className="form-feedback success" role="status">{notice}</p>}
    {settings.error && <div className="data-error" role="alert">{settings.error} 当前按北京时间显示。</div>}
    {anniversaries.error ? <div className="card data-error" role="alert"><p>{anniversaries.error}</p><ReloadButton/></div>
      : entries.length === 0 ? <section className="card collection-empty"><span className="card-icon"><Icon name="calendar"/></span><h2 className="serif">把第一个特别的日子留下来</h2><p>生日、第一次见面，或任何你们想一起记住的那一天。</p><Link href="/anniversaries/new" className="text-link">添加我们的第一个纪念日 →</Link></section>
        : <div className="anniversary-grid">{entries.map(entry => <article className="card anniversary-card" key={entry.id}>
          <div className="card-head"><span className="eyebrow">{ANNIVERSARY_KINDS[entry.kind]}</span><span className="recurrence-label">{entry.repeat_rule === "yearly" ? "每年纪念" : "仅此一次"}</span></div>
          <h2 className="serif">{entry.title}</h2>
          <div className={`countdown ${entry.occurrence?.days === 0 ? "is-today" : ""}`}>{entry.occurrence ? entry.occurrence.days === 0 ? <strong>就是今天</strong> : <><span>还有</span><strong>{entry.occurrence.days}</strong><span>天</span></> : <strong className="past-label">已珍藏的日子</strong>}</div>
          <p className="anniversary-date">{entry.occurrence ? formatCalendarDate(entry.occurrence.date) : formatCalendarDate(entry.event_date)}</p>
          {entry.note && <p className="anniversary-note">{entry.note}</p>}
          <div className="anniversary-actions"><Link href={`/anniversaries/${entry.id}/edit`} className="text-link" aria-label={`编辑${entry.title}`}>编辑</Link><RemoveAnniversary id={entry.id} revision={entry.updated_at} title={entry.title}/></div>
        </article>)}</div>}
    <p className="footer-note">EVERY DATE HOLDS A LITTLE STORY</p>
  </AppShell>;
}
