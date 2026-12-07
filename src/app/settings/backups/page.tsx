import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { ExportPanel } from "@/features/archive/export-panel";
export const metadata: Metadata = { title: "导出与备份" };
export default async function Page() {
  await connection();
  const context = await privateContext(), settings = await loadSettings(context);
  return <AppShell authenticated active="/settings" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">KEEP OUR WORLD SAFE</span><h1 className="serif">给回忆留一份备份</h1><p>先下载，确认文件完整，再把另一份放到安全的位置。</p></div><Link href="/settings" className="text-link">返回设置 →</Link></div><div className="editor-layout"><ExportPanel/><aside className="editor-aside"><h2 className="serif">资料与文件，一起保管。</h2><p>仅下载资料 JSON 或媒体清单，不能找回丢失的图片和视频。媒体 ZIP 才包含实际文件。</p><p>这些是你们的私人内容，建议保存到加密磁盘，并保留一份离线副本。下载不包含账号密码或密钥。</p><div className="aside-rule"/><p>更换整个网站的托管项目时，还需要单独保留登录服务与平台配置。恢复前先在隔离环境演练；本页面不会覆盖现有数据。</p><a className="text-link" href="https://supabase.com/docs/guides/platform/backups" target="_blank" rel="noopener noreferrer">Supabase 备份说明 ↗</a></aside></div></AppShell>;
}
