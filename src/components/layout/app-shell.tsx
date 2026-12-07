import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { logout } from "@/features/auth/actions";
import {PrivateImage} from "@/features/media/private-image";

const navigation: { label: string; icon: IconName; phase?: string; href?: string }[] = [
  { label: "首页概览", icon: "home", href: "/" },
  { label: "恋爱相册", icon: "photo", href: "/albums" },
  { label: "恋爱时间轴", icon: "timeline", href: "/memories" },
  { label: "情书空间", icon: "letter", href: "/letters" },
  { label: "恋爱日记", icon: "diary", href: "/diary" },
  { label: "纪念日", icon: "calendar", href: "/anniversaries" },
  { label: "愿望清单", icon: "wish", href: "/wishes" },
  { label: "旅行记录", icon: "trip", href: "/trips" },
  { label: "专属音乐", icon: "music", href: "/music" },
  { label: "搜索", icon: "diary", href: "/search" },
  { label: "回收站", icon: "clock", href: "/recycle-bin" },
  { label: "网站设置", icon: "settings", href: "/settings" },
];

type Profile = { title?: string; partner_a_name?: string; partner_b_name?: string;theme?:string;partner_a_avatar_media_id?:string|null;partner_b_avatar_media_id?:string|null };

function Brand({ title }: { title?: string }) {
  return <div className="brand"><span className="brand-mark" aria-hidden="true">w</span><div className="brand-copy"><div className="brand-title">{title || "我们的两个人"}</div><div className="brand-subtitle">OUR LITTLE WORLD</div></div></div>;
}

function getHealthAppUrl() {
  const configuredUrl = process.env.HEALTH_APP_URL?.trim();
  if (!configuredUrl) return null;

  const url = URL.parse(configuredUrl);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port ||
      url.pathname !== "/" || url.search || url.hash) {
    return null;
  }

  return url.origin;
}

function Navigation({ active, healthAppUrl }: { active: string; healthAppUrl: string | null }) {
  return <nav className="side-nav" aria-label="主导航">
    {navigation.map(item => item.href
      ? <Link key={item.label} href={item.href} className={`nav-item ${item.href === active ? "active" : ""}`} aria-current={item.href === active ? "page" : undefined}><Icon name={item.icon}/>{item.label}</Link>
      : <div className="nav-item future" key={item.label} aria-disabled="true"><Icon name={item.icon}/>{item.label}<small>{item.phase}</small></div>)}
    {healthAppUrl && (
      <a className="nav-item" href={healthAppUrl} referrerPolicy="no-referrer">
        <Icon name="wish" />
        健康管理
      </a>
    )}
  </nav>;
}

export function AppShell({ children, authenticated, active = "/", profile = {} }: { children: React.ReactNode; authenticated: boolean; active?: string; profile?: Profile }) {
  const healthAppUrl = authenticated ? getHealthAppUrl() : null;
  const label = navigation.find(item => item.href === active)?.label ?? "我们的空间";
  const names = [profile.partner_a_name || "你", profile.partner_b_name || "另一半"];
  const avatars=[profile.partner_a_avatar_media_id,profile.partner_b_avatar_media_id];
  const theme=["minimal-luxury","warm-rose","forest-mist"].includes(profile.theme??"")?profile.theme:"minimal-luxury";
  return <><a className="skip-link" href="#main-content">跳到主要内容</a><div className="app-shell" data-theme={theme}>
    <aside className="sidebar"><Brand title={profile.title}/><div className="side-section"><p className="side-label">我们的空间</p><Navigation active={active} healthAppUrl={healthAppUrl}/></div><div className="sidebar-bottom"><p>“在平凡的日子里，<br/>收藏只属于我们的片刻。”</p></div></aside>
    <div>
      <details className="mobile-top"><summary><Brand title={profile.title}/><Icon name="menu" width={20} height={20}/></summary><Navigation active={active} healthAppUrl={healthAppUrl}/></details>
      <header className="topbar"><div className="breadcrumb">我们的空间&nbsp; / &nbsp;<strong>{label}</strong></div><div className="top-actions"><div className="avatar-pair" aria-label={`${names[0]}与${names[1]}的头像`}>{names.map((name, index) => <span key={index} title={name}>{avatars[index]?<PrivateImage key={avatars[index]} id={avatars[index]!} alt={name+"的头像"} fallback={Array.from(name)[0]}/>:Array.from(name)[0]}</span>)}</div>{authenticated ? <form action={logout}><button type="submit">退出登录</button></form> : <Link href="/login">登录</Link>}</div></header>
      <main id="main-content" className="main-content" tabIndex={-1}>{children}</main>
    </div>
  </div></>;
}
