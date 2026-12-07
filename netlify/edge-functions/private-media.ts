import { privateMedia } from "../lib/private-media.ts";

export default function handlePrivateMedia(request: Request) {
  const platform = globalThis as typeof globalThis & { Netlify?: { env: { get(name: string): string | undefined } } };
  if (platform.Netlify?.env.get("OLW_DEMO") === "1") {
    return new Response(JSON.stringify({ message: "本地演示未连接数据库。" }), { status: 503, headers: { "content-type": "application/json; charset=utf-8" } });
  }
  return privateMedia(request, {
    url: platform.Netlify?.env.get("NEXT_PUBLIC_SUPABASE_URL"),
    key: platform.Netlify?.env.get("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    allowedUserId: platform.Netlify?.env.get("ALLOWED_SUPABASE_USER_ID"),
  });
}
