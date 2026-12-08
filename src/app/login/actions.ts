"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  authErrorMessage,
  BAD_EMAIL,
  CONFIRM_EMAIL_ON,
  looksLikeEmail,
  MIN_PASSWORD,
  SIGN_IN_OFF,
  WEAK_PASSWORD,
} from "@/lib/auth-messages";
import { safeNext } from "@/lib/safe-next";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Mode = "signin" | "signup";
// email and mode come back so the form keeps them. The password never does.
export type AuthState = { status: "idle" | "error" | "notice"; message?: string; email: string; mode: Mode };

// The confirmation link comes back to this host. The middleware has already checked the Host header is the app host.
async function thisOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "development" ? "http" : "https");
  return `${proto}://${host}`;
}

function read(form: FormData) {
  return {
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
    next: safeNext(String(form.get("next") ?? "")),
  };
}

function check(email: string, password: string, mode: Mode): string | null {
  if (!looksLikeEmail(email)) return BAD_EMAIL;
  if (!supabaseEnv()) return SIGN_IN_OFF;
  if (mode === "signup" && password.length < MIN_PASSWORD) return WEAK_PASSWORD;
  if (!password) return authErrorMessage({ code: "invalid_credentials" });
  return null;
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email, password, next } = read(form);
  const bad = check(email, password, "signin");
  if (bad) return { status: "error", message: bad, email, mode: "signin" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("[auth] signIn failed", { status: error.status, code: error.code });
    return { status: "error", message: authErrorMessage(error), email, mode: "signin" };
  }
  redirect(next);
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email, password, next } = read(form);
  const bad = check(email, password, "signup");
  if (bad) return { status: "error", message: bad, email, mode: "signup" };

  const emailRedirectTo = `${await thisOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo } });
  if (error) {
    console.error("[auth] signUp failed", { status: error.status, code: error.code });
    return { status: "error", message: authErrorMessage(error), email, mode: "signup" };
  }
  // "Confirm email" is still on: a user (or an existing email's empty identities) but no session.
  if (!data.session) return { status: "notice", message: CONFIRM_EMAIL_ON, email, mode: "signin" };
  redirect(next);
}
