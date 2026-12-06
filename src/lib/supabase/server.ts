import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "./env";

// Per-request client that acts as the signed-in user (session in cookies). Create one per request.
// Cookie writes work in Server Functions and Route Handlers. Pages cannot set cookies, so the
// session refresh for page renders belongs in middleware, which comes with sign-in (N6).
export async function createSupabaseServerClient() {
  const { url, key } = requireSupabaseEnv();
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
      },
    },
  });
}

// Anonymous client for guest pages: no cookies, no session, so RLS shows published weddings only
// and the page never depends on who is looking at it.
export function createSupabasePublicClient() {
  const { url, key } = requireSupabaseEnv();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
