import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { selectWithFraming } from "@/lib/framing";
import { isValidSlug } from "@/lib/host";
import { safeNext } from "@/lib/safe-next";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WEDDING_COLUMNS, weddingFromRow, type WeddingRow } from "@/lib/wedding-row";
import { templates } from "@/templates";
import { PreviewBar } from "./preview-bar";

export const metadata: Metadata = {
  title: "Preview · Nimto",
  robots: { index: false, follow: false },
};

// The couple's own page, draft or not, as guests will see it. Same rules as the editor:
// app host only (the middleware sends /dashboard on a wedding host to a 404), signed in, member only.
export default async function PreviewPage({ params, searchParams }: PageProps<"/dashboard/w/[subdomain]/preview">) {
  await connection();
  const { subdomain } = await params;
  // embed=1: the editor's live preview frame, which has its own controls, so no bar.
  const embed = (await searchParams).embed === "1";
  const login = `/login?next=${encodeURIComponent(safeNext(`/dashboard/w/${encodeURIComponent(subdomain)}/preview`))}`;
  // Without Supabase env nobody can be signed in, so this is the signed-out path.
  if (!supabaseEnv()) redirect(login);

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(login);
  if (!isValidSlug(subdomain)) notFound();

  // Published weddings are readable by everyone: the inner join on wedding_members keeps only a member's wedding.
  const userId = auth.user.id;
  const { data, error } = await selectWithFraming(`${WEDDING_COLUMNS}, status, wedding_members!inner()`, (columns) =>
    supabase
      .from("weddings")
      .select(columns)
      .eq("subdomain", subdomain)
      .eq("wedding_members.user_id", userId)
      .maybeSingle<WeddingRow & { status: string }>(),
  );
  if (error) throw new Error("Could not load your wedding");
  if (!data) notFound();

  const wedding = weddingFromRow(data);
  const Template = templates[wedding.template].component;
  return (
    <>
      {!embed && <PreviewBar subdomain={data.subdomain} published={data.status === "published"} />}
      <Template wedding={wedding} preview />
    </>
  );
}
