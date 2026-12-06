"use server";

import { headers } from "next/headers";
import { looksLikeEmail, sendLinkErrorMessage, BAD_EMAIL, SIGN_IN_OFF } from "@/lib/auth-messages";
import { safeNext } from "@/lib/safe-next";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SendLinkState = { status: "idle" } | { status: "sent"; email: string } | { status: "error"; message: string };

// The link comes back to this host. The middleware has already checked the Host header is the app host.
async function thisOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "development" ? "http" : "https");
  return `${proto}://${host}`;
}

export async function sendLink(_prev: SendLinkState, form: FormData): Promise<SendLinkState> {
  const email = String(form.get("email") ?? "").trim();
  if (!looksLikeEmail(email)) return { status: "error", message: BAD_EMAIL };
  if (!supabaseEnv()) return { status: "error", message: SIGN_IN_OFF };

  const next = safeNext(String(form.get("next") ?? ""));
  const emailRedirectTo = `${await thisOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo } });
  if (error) return { status: "error", message: sendLinkErrorMessage(error) };
  return { status: "sent", email };
}
