// Photo upload. The browser has already compressed the picture (src/app/dashboard/w/[subdomain]/photos.tsx).
// Order: signed in -> member and cap check (through the user's session, so RLS decides) -> storage put -> insert.
// If the insert fails the stored file is removed again. The database enforces the cap too (0006_photo_bucket.sql).
// Storage is Supabase Storage (default) or R2, chosen in src/lib/photo-storage.ts; both use the same keys.
import { randomUUID } from "node:crypto";
import { canAddGallery, inRange, MAX_BYTES, photoKey, PHOTO_COLUMNS, sniffImage, STORAGE_MISSING, type EditorPhoto } from "@/lib/photos";
import { photoStorage } from "@/lib/photo-storage";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isPaid = (w: { is_paid: unknown }) => w.is_paid === true;
const fail = (error: string, status: number) => Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  if (!supabaseEnv()) return fail("You've been signed out. Sign in again.", 401);
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("You've been signed out. Sign in again.", 401);

  const storage = await photoStorage(supabase);
  if (!storage) return fail(STORAGE_MISSING, 503);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("That upload could not be read.", 400);
  }
  const weddingId = form.get("wedding");
  const kind = form.get("kind");
  const file = form.get("file");
  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (typeof weddingId !== "string" || !UUID.test(weddingId) || (kind !== "cover" && kind !== "gallery") || !(file instanceof Blob))
    return fail("That upload could not be read.", 400);
  if (!inRange(width) || !inRange(height)) return fail("That photo's size is not allowed.", 400);
  if (file.size === 0 || file.size > MAX_BYTES) return fail("That photo is too large. Try a smaller one.", 413);
  const bytes = await file.arrayBuffer();
  const sniffed = sniffImage(new Uint8Array(bytes, 0, 12));
  if (!sniffed) return fail("Only WebP or JPEG photos are accepted.", 415);

  // Membership: a published wedding's row is readable by everyone, so ask the member function itself.
  const { data: member } = await supabase.rpc("is_wedding_member", { wid: weddingId });
  if (member !== true) return fail("This isn't in your wedding any more. Reload the page.", 403);

  const { data: wedding } = await supabase.from("weddings").select("is_paid").eq("id", weddingId).maybeSingle();
  if (!wedding) return fail("This isn't in your wedding any more. Reload the page.", 403);
  const { data: existing } = await supabase.from("photos").select("id, kind, r2_key, sort").eq("wedding_id", weddingId);
  const rows = existing ?? [];
  const gallery = rows.filter((r) => r.kind === "gallery");
  if (kind === "gallery" && !canAddGallery(gallery.length, wedding.is_paid === true))
    return fail(isPaid(wedding) ? `The gallery is full (${gallery.length} photos).` : "Free weddings have one gallery photo. A gallery of up to 10 comes with Premium.", 409);

  const key = photoKey(weddingId, randomUUID(), sniffed.ext);
  try {
    await storage.put(key, bytes, sniffed.type);
  } catch {
    return fail("Couldn't upload that photo. Try again.", 500);
  }

  // A new cover replaces the old one: the unique index allows only one, so the old row goes first.
  let replaced: string | null = null;
  if (kind === "cover") {
    const old = rows.find((r) => r.kind === "cover");
    if (old) {
      const { error } = await supabase.from("photos").delete().eq("id", old.id);
      if (error) {
        await storage.remove(key).catch(() => {});
        return fail("Couldn't replace the cover photo. Try again.", 500);
      }
      replaced = old.r2_key;
    }
  }
  const sort = kind === "gallery" ? Math.max(0, ...gallery.map((g) => g.sort)) + 1 : 0;
  const { data, error } = await supabase
    .from("photos")
    .insert({ wedding_id: weddingId, kind, r2_key: key, width, height, sort })
    .select(PHOTO_COLUMNS)
    .single<EditorPhoto>();
  if (error || !data) {
    await storage.remove(key).catch(() => {}); // an orphan is possible only if this fails too
    const full = error?.message.includes("photo limit reached");
    return fail(full ? "The gallery is full." : "Couldn't save that photo. Try again.", full ? 409 : 500);
  }
  if (replaced) await storage.remove(replaced).catch(() => {});
  return Response.json({ ok: true, photo: data });
}
