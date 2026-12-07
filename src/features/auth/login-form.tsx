"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { Button } from "@/components/ui/button";

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: "" });
  return <form action={action} className="login-form">
    <span className="eyebrow">WELCOME BACK</span><h2 className="serif">欢迎回来</h2>
    <p>输入我们共同的账号，继续收藏生活里的每个片刻。</p>
    {!configured && <div className="form-message" role="status">尚未配置 Supabase。请先复制 .env.example 为 .env.local，填写项目参数和允许登录的用户 ID。</div>}
    {state.error && <div className="form-message" role="alert">{state.error}{state.diagnostic && <div className="login-diagnostic">诊断：{state.diagnostic.code} · 状态 {state.diagnostic.status ?? "无"} · {state.diagnostic.description}</div>}</div>}
    <div className="field"><label htmlFor="email">邮箱地址</label><input id="email" name="email" type="email" autoComplete="username" placeholder="请输入邮箱" required disabled={!configured || pending}/></div>
    <div className="field"><label htmlFor="password">密码</label><input id="password" name="password" type="password" autoComplete="current-password" placeholder="请输入密码" required disabled={!configured || pending}/></div>
    <Button type="submit" className="primary-button" disabled={!configured || pending}>{pending ? "正在登录…" : "进入我们的小世界"}</Button>
    <p className="form-note">此网站只对预先创建的共同账号开放，不提供公开注册。</p>
  </form>;
}
