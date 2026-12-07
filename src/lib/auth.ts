import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { assertDemoIsolation, demoMode } from "@/lib/server/demo-mode.mjs";
import { demoClient, demoUser } from "@/features/demo/memory.mjs";

export function getAuthConfig() {
  assertDemoIsolation(process.env);
  if (demoMode(process.env)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const allowedUserId = process.env.ALLOWED_SUPABASE_USER_ID;
  return url && publishableKey && allowedUserId ? { url, publishableKey, allowedUserId } : null;
}

export async function createSupabaseServerClient() {
  assertDemoIsolation(process.env);
  if (demoMode(process.env)) return demoClient() as unknown as ReturnType<typeof createServerClient<Database>>;
  const config = getAuthConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies. proxy.ts refreshes sessions.
        }
      },
    },
  });
}

export async function getCurrentUser(): Promise<User | null> {
  assertDemoIsolation(process.env);
  if (demoMode(process.env)) return demoUser as User;
  const config = getAuthConfig();
  if (!config) return null;
  try {
    const client = await createSupabaseServerClient();
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error || data.user?.id !== config.allowedUserId) return null;
    return data.user;
  } catch {
    return null;
  }
}

export async function requireAllowedUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
