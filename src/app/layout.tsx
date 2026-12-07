import type { Metadata } from "next";
import { connection } from "next/server";
import { demoMode } from "@/lib/server/demo-mode.mjs";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "我们的两个人", template: "%s · 我们的两个人" },
  description: "只属于两个人的私人回忆空间。",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const demo = demoMode(process.env);
  return <html lang="zh-CN"><body>{demo ? <p className="demo-banner" role="status">本地演示 · 虚构数据 · 未连接数据库</p> : null}{children}</body></html>;
}
