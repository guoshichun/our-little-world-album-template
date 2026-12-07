import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { assertDemoIsolation, demoMode } from "@/lib/server/demo-mode.mjs";

function privateResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

function redirectToLogin(request: NextRequest, response: NextResponse) {
  const redirect = request.nextUrl.pathname.startsWith("/api/")
    ? NextResponse.json({ message: "请先登录。" }, { status: 401 })
    : NextResponse.redirect(new URL("/login", request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = response.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return privateResponse(redirect);
}

export async function proxy(request: NextRequest) {
  assertDemoIsolation(process.env);
  if (demoMode(process.env)) return privateResponse(NextResponse.next({ request }));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const allowedUserId = process.env.ALLOWED_SUPABASE_USER_ID;
  const isLoginPage = request.nextUrl.pathname === "/login";
  if (!url || !key || !allowedUserId) {
    const response = NextResponse.next({ request });
    return isLoginPage ? privateResponse(response) : redirectToLogin(request, response);
  }
  let response = NextResponse.next({ request });
  const client = createServerClient(url, key, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(toSet, headers) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  let userId: string | undefined;
  try {
    const { data } = await client.auth.getUser();
    userId = data.user?.id;
  } catch {
    // Auth outages fail closed for private routes below.
  }
  if (userId && userId !== allowedUserId) {
    try {
      await client.auth.signOut({ scope: "local" });
    } catch {
      // The page-level check still rejects this user if sign-out fails.
    }
    return isLoginPage ? privateResponse(response) : redirectToLogin(request, response);
  }
  if (!userId && !isLoginPage) return redirectToLogin(request, response);
  return privateResponse(response);
}

export const config = { matcher: ["/((?!_next/|icon.svg|favicon.ico|robots.txt).*)"] };
