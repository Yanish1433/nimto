import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { editorPath, loginPath, parseDesign } from "@/lib/design-intent";
import { selectWithFraming } from "@/lib/framing";
import { isValidSlug } from "@/lib/host";
import { paymentOptions } from "@/lib/payments/config";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { pickerTemplates, templates } from "@/templates";
import { EditorView } from "./editor-view";
import { EDITOR_COLUMNS, type EditorWedding, type TemplateOption } from "./editor-types";

export const metadata: Metadata = { title: "Edit your wedding · Nimto" };

export default async function EditorPage({ params, searchParams }: PageProps<"/dashboard/w/[subdomain]">) {
  await connection();
  const { subdomain } = await params;
  const query = await searchParams;
  // Only preselected in the editor; opening a link never changes a wedding's design.
  const design = parseDesign(query.design);
  const claimed = query.claimed === "1";
  const login = loginPath(editorPath(subdomain, design, claimed));
  // Without Supabase env nobody can be signed in, so this is the signed-out path.
  if (!supabaseEnv()) redirect(login);

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(login);
  if (!isValidSlug(subdomain)) notFound();

  // Published weddings are readable by everyone, so "can read" is not "may edit": the inner join on
  // wedding_members (whose RLS shows a user only their own weddings' members) keeps only a member's wedding.
  const userId = auth.user.id;
  const { data, error } = await selectWithFraming(`${EDITOR_COLUMNS}, wedding_members!inner()`, (columns) =>
    supabase
      .from("weddings")
      .select(columns)
      .eq("subdomain", subdomain)
      .eq("wedding_members.user_id", userId)
      // The same order as the move action and the guest page: sort, then id (see bySortThenId).
      .order("sort", { referencedTable: "events" })
      .order("id", { referencedTable: "events" })
      .order("sort", { referencedTable: "sections" })
      .order("id", { referencedTable: "sections" })
      .order("sort", { referencedTable: "photos" })
      .order("id", { referencedTable: "photos" })
      .maybeSingle(),
  );
  if (error) {
    console.error("[editor] load failed", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    throw new Error("Could not load your wedding");
  }
  if (!data) notFound();

  // An empty embed filters without returning the member rows.
  // The picker lists the current designs only. A wedding on a retired one (Sindoor) or on an id the app
  // can't render yet (lokta, janti: shown as Sindoor, like weddingFromRow) gets it named as its current design.
  const options: TemplateOption[] = pickerTemplates.map(({ id, name, premium, swatch }) => ({ id, name, premium, swatch }));
  const current = (data as unknown as EditorWedding).template;
  const shown = current in templates ? templates[current as keyof typeof templates] : templates.sindoor;
  const legacy = options.some((o) => o.id === shown.id) ? null : { id: shown.id, name: shown.name };
  // Set by the way back from eSewa or Khalti (src/lib/payments/settle.ts).
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const available = paymentOptions((await headers()).get("host"));
  const payment = { ...available, result: one(query.payment), reference: one(query.ref) };
  return (
    <EditorView
      wedding={data as unknown as EditorWedding}
      templates={options}
      legacy={legacy}
      intent={design && { design, claimed }}
      payment={payment}
    />
  );
}
