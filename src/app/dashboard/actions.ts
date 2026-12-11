"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { claimErrorMessage, SLUG_RULE } from "../../lib/auth-messages";
import { dashboardPath, editorPath, loginPath, parseDesign } from "../../lib/design-intent";
import { isValidSlug } from "../../lib/host";
import { supabaseEnv } from "../../lib/supabase/env";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import { setWeddingTemplate } from "./w/[subdomain]/actions";

export type ClaimState = { status: "idle" } | { status: "claimed"; subdomain: string } | { status: "error"; message: string };

export async function claimWedding(_prev: ClaimState, form: FormData): Promise<ClaimState> {
  const subdomain = String(form.get("subdomain") ?? "").trim().toLowerCase();
  if (!isValidSlug(subdomain)) return { status: "error", message: SLUG_RULE };
  const design = parseDesign(form.get("design"));
  const login = loginPath(dashboardPath(design));
  if (!supabaseEnv()) redirect(login);

  const supabase = await createSupabaseServerClient();
  // A Server Action is a public endpoint: check the user here, not only on the page.
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(login);

  const { data: weddingId, error } = await supabase.rpc("create_wedding", { subdomain });
  if (error) return { status: "error", message: claimErrorMessage(error) };
  revalidatePath("/dashboard");
  if (!design) return { status: "claimed", subdomain };

  // create_wedding takes no template, so this is a second call. The wedding exists whatever it answers (a premium
  // design on an unpaid wedding is refused), so never report an error here: the editor shows what was applied.
  try {
    await setWeddingTemplate(String(weddingId), design);
  } catch (err) {
    console.error("[dashboard] design not applied", err);
  }
  redirect(editorPath(subdomain, design, true));
}

export async function signOut() {
  if (supabaseEnv()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
