import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { Database } from "../../src/types/database.ts";
import { SUPPORTED_MIME } from "../../src/features/media/constants.ts";
import { DOWNLOAD_UUID } from "../../src/features/archive/private-download-contract.ts";

type AuthConfig = { url?: string; key?: string; allowedUserId?: string };
const SECURITY_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0", "Pragma": "no-cache", "Expires": "0",
  "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
};

export async function privateMedia(request: Request, config: AuthConfig, dependencies: { makeClient?: typeof createServerClient; fetcher?: typeof fetch } = {}) {
  const headers = new Headers(SECURITY_HEADERS), url = new URL(request.url);
  const json = (message: string, status: number) => Response.json({ message }, { status, headers });
  if (!config.url || !config.key || !config.allowedUserId) return json("请先登录。", 401);
  if (!DOWNLOAD_UUID.test(config.allowedUserId)) return json("请先登录。", 401);
  if (!["GET", "HEAD"].includes(request.method)) { headers.set("Allow", "GET, HEAD"); return json("不支持此请求方式。", 405); }
  if (request.headers.has("origin") && request.headers.get("origin") !== url.origin) return json("请从本站页面查看。", 403);
  const match = /^\/api\/media\/([0-9a-f-]{36})\/asset$/.exec(url.pathname);
  if (!match || !DOWNLOAD_UUID.test(match[1])) return json("文件不存在或不可访问。", 404);
  const id = match[1], fetcher = dependencies.fetcher ?? fetch;
  const networkFetch: typeof fetch = async (input, init) => {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
    try {
      return await fetcher(input, { ...init, signal: AbortSignal.any([request.signal, controller.signal, ...(init?.signal ? [init.signal] : [])]) });
    } finally { clearTimeout(timer); }
  };
  try {
    const configured = new URL(config.url);
    if (configured.protocol !== "https:" && !(configured.protocol === "http:" && ["localhost", "127.0.0.1"].includes(configured.hostname))) return json("文件服务暂时不可用。", 503);
    const client = (dependencies.makeClient ?? createServerClient)<Database>(config.url, config.key, {
      global: { fetch: networkFetch },
      cookies: {
        getAll: () => parseCookieHeader(request.headers.get("cookie") ?? ""),
        setAll: values => { for (const cookie of values) headers.append("Set-Cookie", serializeCookieHeader(cookie.name, cookie.value, cookie.options)); },
      },
    });
    // Authorization always uses a server-verified identity, including after cookie refresh.
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return json("请先登录。", 401);
    if (auth.user.id !== config.allowedUserId) {
      await client.auth.signOut({ scope: "local" }).catch(() => undefined);
      return json("请先登录。", 401);
    }
    const { data: media, error } = await client.from("media").select("id,user_id,mime_type,storage_path,thumbnail_path")
      .eq("user_id", auth.user.id).eq("id", id).is("deleted_at", null).maybeSingle();
    if (error) return json("暂时无法读取文件。", 503);
    if (!media || media.user_id !== auth.user.id || media.id !== id || !Object.hasOwn(SUPPORTED_MIME, media.mime_type)) return json("文件不存在或不可访问。", 404);
    const thumbnail = url.searchParams.get("variant") === "thumbnail" && !!media.thumbnail_path;
    const objectPath = thumbnail ? media.thumbnail_path! : media.storage_path;
    const pieces = objectPath.split("/");
    if (pieces.length !== 3 || pieces[0] !== auth.user.id || pieces[1] !== id || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(pieces[2])) return json("文件不可访问。", 404);
    const range = request.headers.get("range");
    if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return json("文件请求范围不正确。", 416);
    const signed = await client.storage.from("private-media").createSignedUrl(objectPath, 60);
    if (signed.error || !signed.data || new URL(signed.data.signedUrl).origin !== configured.origin) return json("暂时无法读取文件。", 503);
    // Signed read URLs remain server-side. Streaming avoids the Node Functions payload cap.
    const upstream = await networkFetch(signed.data.signedUrl, { method: request.method, redirect: "error", cache: "no-store", headers: range ? { Range: range } : {} });
    if (!upstream.ok && upstream.status !== 206) {
      await upstream.body?.cancel();
      return json("暂时无法读取文件。", upstream.status === 416 ? 416 : 503);
    }
    headers.set("Content-Type", thumbnail ? "image/webp" : media.mime_type);
    const extension = thumbnail ? "webp" : SUPPORTED_MIME[media.mime_type as keyof typeof SUPPORTED_MIME];
    headers.set("Content-Disposition", `${url.searchParams.get("download") === "1" ? "attachment" : "inline"}; filename="${id}.${extension}"`);
    for (const name of ["content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(request.method === "HEAD" ? null : upstream.body, { status: upstream.status, headers });
  } catch { return json("文件连接暂时中断，请重试。", 503); }
}
