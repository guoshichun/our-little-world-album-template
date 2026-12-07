import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { LoginForm } from "@/features/auth/login-form";
import { getAuthConfig, getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "登录" };

export default async function LoginPage() {
  await connection();
  if (await getCurrentUser()) redirect("/");
  return <main className="login-page">
    <section className="login-art"><div className="brand"><span className="brand-mark" aria-hidden="true">w</span><div><div className="brand-title">我们的两个人</div><div className="brand-subtitle">OUR LITTLE WORLD</div></div></div><div><span className="eyebrow" style={{ color: "#eee0d3" }}>A PLACE JUST FOR US</span><h1 className="serif">所有美好的回忆，<br/>都有一个归处。</h1><p>一个只属于我们两个人的地方，<br/>珍藏每一次心动与每一段平凡的日常。</p></div><span style={{ fontSize: 11, opacity: .8 }}>© Our Little World</span></section>
    <section className="login-form-wrap"><LoginForm configured={!!getAuthConfig()}/></section>
  </main>;
}
