import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { dashboardPath, loginPath, pickedDesign } from "@/lib/design-intent";
import { DEFAULT_ROOT_DOMAIN } from "@/lib/host";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DashboardView, type DashboardWedding } from "./dashboard-view";

export const metadata: Metadata = { title: "Your weddings · Nimto" };

const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN).toLowerCase().replace(/\.$/, "");
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  // Per request, whatever the build env: never a prerendered page or a prerendered redirect.
  await connection();
  // "Use this design" on the marketing site lands here with ?design=; it survives the trip through sign-in.
  const design = pickedDesign((await searchParams).design);
  const login = loginPath(dashboardPath(design?.id));
  // Without Supabase env nobody can be signed in, so this is the signed-out path.
  if (!supabaseEnv()) redirect(login);

  const supabase = await createSupabaseServerClient();
  // getUser asks Supabase Auth, so a forged or revoked cookie never passes (getSession alone would trust it).
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(login);

  // Through wedding_members, not weddings: published weddings are readable by everyone,
  // so "weddings I can read" is not "my weddings". RLS still limits rows to this user's weddings.
  const { data, error } = await supabase
    .from("wedding_members")
    .select("weddings(subdomain, status)")
    .eq("user_id", auth.user.id);
  if (error) throw new Error("Could not load your weddings");

  const weddings: DashboardWedding[] = (data ?? [])
    .flatMap((row) => (row as { weddings: DashboardWedding | DashboardWedding[] | null }).weddings ?? [])
    .sort((a, b) => a.subdomain.localeCompare(b.subdomain));

  return <DashboardView email={auth.user.email ?? ""} weddings={weddings} rootDomain={rootDomain} design={design} />;
}
