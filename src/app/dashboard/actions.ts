"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { claimErrorMessage, SLUG_RULE } from "@/lib/auth-messages";
import { isValidSlug } from "@/lib/host";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ClaimState = { status: "idle" } | { status: "claimed"; subdomain: string } | { status: "error"; message: string };

const LOGIN = "/login?next=/dashboard";

export async function claimWedding(_prev: ClaimState, form: FormData): Promise<ClaimState> {
  const subdomain = String(form.get("subdomain") ?? "").trim().toLowerCase();
  if (!isValidSlug(subdomain)) return { status: "error", message: SLUG_RULE };
  if (!supabaseEnv()) redirect(LOGIN);

  const supabase = await createSupabaseServerClient();
  // A Server Action is a public endpoint: check the user here, not only on the page.
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(LOGIN);

  const { error } = await supabase.rpc("create_wedding", { subdomain });
  if (error) return { status: "error", message: claimErrorMessage(error) };
  revalidatePath("/dashboard");
  return { status: "claimed", subdomain };
}

export async function signOut() {
  if (supabaseEnv()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
