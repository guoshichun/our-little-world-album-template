import "server-only";
import { createSupabaseServerClient, getCurrentUser, requireAllowedUser } from "@/lib/auth";

export async function privateContext() {
  const user = await requireAllowedUser();
  const client = await createSupabaseServerClient();
  if (!client) throw new Error("Private data client unavailable");
  return { user, client };
}

export type PrivateContext = Awaited<ReturnType<typeof privateContext>>;
export type LoadResult<T> = { data: T; error: string | null };

export async function privateApiContext(): Promise<PrivateContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const client = await createSupabaseServerClient();
  return client ? { user, client } : null;
}
