// Delete one photo (row first, which RLS limits to members; then its stored file) or move it in the gallery.
import { FRAMING_MISSING, isFramingMissing, parseFraming } from "@/lib/framing";
import { PHOTO_COLUMNS, STORAGE_MISSING } from "@/lib/photos";
import { photoStorage } from "@/lib/photo-storage";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (error: string, status: number) => Response.json({ ok: false, error }, { status });

async function signedIn() {
  if (!supabaseEnv()) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? supabase : null;
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail("This photo isn't in your wedding any more.", 404);
  const supabase = await signedIn();
  if (!supabase) return fail("You've been signed out. Sign in again.", 401);
  const storage = await photoStorage(supabase);
  if (!storage) return fail(STORAGE_MISSING, 503);
  const { data, error } = await supabase.from("photos").delete().eq("id", id).select("r2_key");
  if (error) return fail("Couldn't delete that photo. Try again.", 500);
  if (!data?.length) return fail("This photo isn't in your wedding any more.", 404);
  await storage.remove(data[0].r2_key).catch(() => {}); // an orphaned file is harmless; the row is gone
  return Response.json({ ok: true });
}

// PATCH {framing: {x, y, zoom} | null}: how the photo sits in its slot (null resets it).
// PATCH {direction: "up" | "down"}: swap this gallery photo with its neighbour.
export async function PATCH(request: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as { direction?: unknown; framing?: unknown } | null;
  if (body && body.framing !== undefined) return saveFraming(id, body.framing);
  const dir = body?.direction;
  if (!UUID.test(id) || (dir !== "up" && dir !== "down")) return fail("That move isn't allowed.", 400);
  const supabase = await signedIn();
  if (!supabase) return fail("You've been signed out. Sign in again.", 401);
  const { data: me } = await supabase.from("photos").select("wedding_id, kind").eq("id", id).maybeSingle();
  if (!me || me.kind !== "gallery") return fail("This photo isn't in your wedding any more.", 404);
  const { data: rows } = await supabase
    .from("photos")
    .select(PHOTO_COLUMNS)
    .eq("wedding_id", me.wedding_id)
    .eq("kind", "gallery")
    .order("sort")
    .order("id");
  const list = rows ?? [];
  const at = list.findIndex((r) => r.id === id);
  const to = dir === "up" ? at - 1 : at + 1;
  if (at < 0 || to < 0 || to >= list.length) return Response.json({ ok: true, photos: list });
  [list[at], list[to]] = [list[to], list[at]];
  // Renumber the whole gallery 1..n so equal sort values can never leave the order unclear.
  const results = await Promise.all(
    list.map((p, i) => (p.sort === i + 1 ? null : supabase.from("photos").update({ sort: i + 1 }).eq("id", p.id))),
  );
  if (results.some((r) => r?.error)) return fail("Couldn't move that photo. Try again.", 500);
  return Response.json({ ok: true, photos: list.map((p, i) => ({ ...p, sort: i + 1 })) });
}

// RLS limits the update to the wedding's members; the grant (0013) to these three columns.
async function saveFraming(id: string, value: unknown) {
  const columns = parseFraming(value);
  if (!UUID.test(id) || !columns) return fail("That framing isn't allowed.", 400);
  const supabase = await signedIn();
  if (!supabase) return fail("You've been signed out. Sign in again.", 401);
  const { data, error } = await supabase.from("photos").update(columns).eq("id", id).select("id");
  if (isFramingMissing(error)) return fail(FRAMING_MISSING, 503);
  if (error) return fail("Couldn't save the framing. Try again.", 500);
  if (!data?.length) return fail("This photo isn't in your wedding any more.", 404);
  return Response.json({ ok: true, framing: columns });
}
