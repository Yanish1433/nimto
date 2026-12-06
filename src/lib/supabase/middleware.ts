import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

// Refreshes the signed-in user's session before the page renders, because pages can't set cookies.
// Called by the middleware for the app host only: wedding pages never create a client.
// Without Supabase env there is no session to refresh, so nothing happens and nothing is fetched.
export async function refreshSession(request: NextRequest): Promise<NextResponse> {
  const env = supabaseEnv();
  if (!env) return NextResponse.next();

  // Sign-in must never take a page down: if anything throws (Auth unreachable, a malformed cookie),
  // the page is served without a refresh (it still checks the user itself) and the next request tries again.
  try {
    return await refreshWith(env, request);
  } catch {
    return NextResponse.next();
  }
}

async function refreshWith(env: { url: string; key: string }, request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      // Set on the request (so this render sees them) and on the response (so the browser keeps them),
      // plus the no-store headers the library sends so a CDN never caches one user's cookies.
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Loads the session and refreshes an expired token. Nothing may run between creating the client and this.
  await supabase.auth.getClaims();
  return response;
}
