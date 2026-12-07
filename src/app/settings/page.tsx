import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { ReloadButton } from "@/components/ui/reload-button";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { SettingsForm } from "@/features/settings/settings-form";

export const metadata: Metadata = { title: "网站设置" };

export default async function SettingsPage() {
  await connection();
  const context = await privateContext();
  const settings = await loadSettings(context);
  const initial = settingsValues(settings.data);
  return <AppShell authenticated active="/settings" profile={initial}>
    <div className="page-heading"><div><span className="eyebrow">MAKE IT OURS</span><h1 className="serif">把这里变成我们的家</h1><p>写下两个人的名字，和故事开始的那一天。</p></div><Link href="/" className="text-link">回到首页</Link></div>
    <div className="editor-layout"><section className="card editor-card">
      {settings.error ? <div className="data-error" role="alert"><p>{settings.error}</p><ReloadButton/></div> : <SettingsForm initial={initial}/>}
    </section><aside className="editor-aside"><span className="eyebrow">A LITTLE REMINDER</span><h2 className="serif">慢慢填写，也很好。</h2><p>留白的地方，以后还可以继续补上。每次保存，首页都会同步更新。</p><div className="aside-rule"/><p>还可以从私人图库选择头像，给这个家换一种温柔的配色。</p><Link href="/settings/appearance" className="text-link">设置头像与主题 →</Link><div className="aside-rule"/><p>为两个人的资料和照片保留一份安全的副本。</p><Link href="/settings/backups" className="text-link">导出与备份 →</Link></aside></div>
  </AppShell>;
}
