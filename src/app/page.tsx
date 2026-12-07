import { connection } from "next/server";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Icon } from "@/components/ui/icon";
import { ReloadButton } from "@/components/ui/reload-button";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { loadAnniversaries } from "@/features/anniversaries/service";
import { loadMedia } from "@/features/media/service";
import { loadMemories } from "@/features/memories/service";
import { loadWritingList } from "@/features/writing/service";
import { PrivateImage } from "@/features/media/private-image";
import { VideoPoster } from "@/features/media/private-video";
import { daysTogether, formatCalendarDate, sortedAnniversaries, todayInTimezone } from "@/lib/dates";

export default async function Home() {
  await connection();
  const context = await privateContext();
  const [settings, anniversaries, photos, memories, diary] = await Promise.all([loadSettings(context), loadAnniversaries(context), loadMedia(context,{limit:4}), loadMemories(context,{limit:2}), loadWritingList(context,"diary")]);
  const profile = settingsValues(settings.data);
  const today = todayInTimezone(profile.timezone);
  const together = settings.error ? null : daysTogether(profile.relationship_start_date || null, today);
  const next = settings.error || anniversaries.error ? null : sortedAnniversaries(anniversaries.data, today).find(entry => entry.occurrence);

  return <AppShell authenticated profile={profile}>
    <div className="page-heading"><div><span className="eyebrow">WELCOME HOME</span><h1 className="serif">{profile.title}</h1><p>{profile.welcome_message}</p></div><span className="date-mark">{formatCalendarDate(today)}</span></div>
    {(settings.error || anniversaries.error || photos.error || memories.error) && <div className="data-error" role="alert"><p>{[settings.error,anniversaries.error,photos.error,memories.error].filter(Boolean).join(" ")}</p><ReloadButton/></div>}
    {!settings.error && !settings.data && <div className="setup-note">先写下你们的名字和故事开始的日期，让这个家多一点属于你们的样子。 <Link href="/settings" className="text-link">填写我们的资料 →</Link></div>}
    <div className="dashboard-grid">
      <section className="hero-card"><span className="eyebrow">A STORY OF US</span><h2 className="hero-title serif">把日子过成<br/>值得珍藏的故事。</h2><p className="hero-copy">照片、文字、旅行和那些微小的瞬间，慢慢装满属于我们的世界。</p><div className="hero-footer"><span className="hero-rule"/>我们的故事，从此开始</div></section>
      <section className="card days-card"><div className="card-head"><h2>在一起的日子</h2><span className="card-icon"><Icon name="clock"/></span></div><div><div className="days-number">{together?.toLocaleString("zh-CN") ?? "—"}<span>天</span></div><p className="days-sub">{settings.error ? "资料暂时未能加载。" : together !== null ? `从 ${formatCalendarDate(profile.relationship_start_date)} 开始，每一天都值得珍藏。` : "设置恋爱开始日期后，这里会显示准确的天数。"}</p></div><Link href="/settings" className="text-link">{together !== null ? "关于我们 →" : "设置开始日期 →"}</Link></section>
      <div className="section-heading"><div><span className="eyebrow">OUR MOMENTS</span><h2 className="serif">最近的回忆</h2></div><Link href="/memories" className="text-link">沿着时间轴看看 →</Link></div>
      <section className="card memory-card recent-media"><div className="card-head"><h2>最近的照片与视频</h2><Link href="/photos" className="text-link">查看全部 →</Link></div>{photos.error?<div className="empty-content"><strong>照片暂时未能加载</strong><p>请稍后重新打开。</p></div>:photos.data.items.length?<div className="home-photo-strip">{photos.data.items.map(item=><Link key={item.id} href={`/photos/${item.id}`}><div className="photo-frame">{item.mime_type.startsWith("image/")?<PrivateImage id={item.id} alt={item.caption||"我们的照片"}/>:<VideoPoster id={item.id} alt={item.caption||"视频封面"} thumbnail={!!item.thumbnail_path}/>}</div><span>{item.caption||"一份小小回忆"}</span></Link>)}</div>:<div className="empty-content"><Icon name="photo"/><strong>还没有留下照片和视频</strong><p><Link href="/photos" className="text-link">上传第一份回忆 →</Link></p></div>}</section>
      <section className="card memory-card"><div className="card-head"><h2>最近的故事</h2><span className="card-icon"><Icon name="timeline"/></span></div>{memories.error?<div className="empty-content"><strong>故事暂时未能加载</strong></div>:memories.data.items.length?<div className="recent-stories">{memories.data.items.map(item=><Link href="/memories" key={item.id}><strong>{item.title}</strong><span>{formatCalendarDate(item.happened_on)}</span></Link>)}</div>:<div className="empty-content"><strong>还没有写下故事</strong><p><Link href="/memories/new" className="text-link">记录第一段回忆 →</Link></p></div>}</section>
      <section className="card memory-card"><div className="card-head"><h2>最近的日记</h2><Link href="/diary" className="text-link">翻一翻 →</Link></div>{diary.error?<div className="empty-content"><strong>日记暂时未能加载</strong><p>{diary.error}</p></div>:diary.data.items.length?<div className="recent-stories">{diary.data.items.slice(0,2).map(item=><Link key={item.id} href={"/diary/"+item.id}><strong>{item.title}</strong><span>{formatCalendarDate(item.date)}</span></Link>)}</div>:<div className="empty-content"><Icon name="diary"/><strong>还没有写下日记</strong><p><Link href="/diary/new" className="text-link">写下今天的小事 →</Link></p></div>}</section>
      <section className="card quote-card"><span className="eyebrow">A LITTLE NOTE</span><blockquote>“最好的时光，是和你一起慢慢走过的日常。”</blockquote><cite>写给我们的每一天</cite></section>
      <section className="card milestone-card"><div className="card-head"><h2>下一个纪念日</h2><Link href="/anniversaries" className="text-link">查看全部 →</Link></div>{next?.occurrence ? <div className="next-milestone"><h3>{next.title}</h3><p>{formatCalendarDate(next.occurrence.date)}</p><div className="compact-countdown">{next.occurrence.days === 0 ? "就是今天" : <>还有 <strong>{next.occurrence.days}</strong> 天</>}</div></div>
        : <div className="empty-content"><strong>{settings.error || anniversaries.error ? "纪念日暂时未能加载" : anniversaries.data.length ? "暂时没有即将到来的纪念日" : "还没有珍藏特别的日子"}</strong>{!settings.error && !anniversaries.error && <p><Link href="/anniversaries/new" className="text-link">添加一个纪念日 →</Link></p>}</div>}</section>
    </div><p className="footer-note">OUR LITTLE WORLD · MADE FOR TWO</p>
  </AppShell>;
}

