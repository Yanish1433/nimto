import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "./env";

// Per-request client that acts as the signed-in user (session in cookies). Create one per request.
// Cookie writes work in Server Functions and Route Handlers. Pages (Server Components) cannot set
// cookies; there Next throws, and the write is dropped on purpose because the middleware has already
// refreshed the session for this request (src/lib/supabase/middleware.ts). Any other error is rethrown.
export async function createSupabaseServerClient() {
  const { url, key } = requireSupabaseEnv();
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch (err) {
          if (!isReadonlyCookiesError(err)) throw err;
        }
      },
    },
  });
}

export const READONLY_COOKIES_MESSAGE = "Cookies can only be modified in a Server Action or Route Handler";

// Next's ReadonlyRequestCookiesError, thrown by cookies().set during a page render. It is exported from
// next/dist/server/web/spec-extension/adapters/request-cookies, but `instanceof` with that export is false
// at runtime: page renders run Next's pre-bundled app-page runtime, which carries its own copy of the class.
// So the message is matched; server.test.ts checks it against the real class and both production runtimes.
export function isReadonlyCookiesError(err: unknown): boolean {
  return err instanceof Error && err.message.startsWith(READONLY_COOKIES_MESSAGE);
}

// Anonymous client for guest pages: no cookies, no session, so RLS shows published weddings only
// and the page never depends on who is looking at it.
export function createSupabasePublicClient() {
  const { url, key } = requireSupabaseEnv();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
