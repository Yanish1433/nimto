import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Only the sign-in link types. Recovery, invite and email-change links are not part of this app yet.
const SIGN_IN_TYPES = new Set<EmailOtpType>(["email", "magiclink", "signup"]);

// The magic link lands here. Two link shapes are accepted:
// - token_hash + type: the email template recommended in the report; works on any device.
// - code: Supabase's default template with the PKCE flow; works in the browser that asked for the link.
// Either way the session cookies are set on this response, then the user goes to `next` (a path on this site).
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const to = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));

  if (supabaseEnv()) {
    const supabase = await createSupabaseServerClient();
    if (tokenHash && type && SIGN_IN_TYPES.has(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) return to(safeNext(params.get("next")));
    } else if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return to(safeNext(params.get("next")));
    }
  }
  return to("/login?error=link");
}
