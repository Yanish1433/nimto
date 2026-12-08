// Old and R2-mode photo addresses (/p/w/<wedding>/<uuid>.webp).
//   supabase mode (default): a 308 redirect to the Supabase public URL, so addresses saved in already-published
//     pages keep working while the bytes come from Supabase, never through the Worker.
//   r2 mode: serves the file from the R2 binding. Chosen over a public bucket URL so there is no extra domain or CORS.
// Keys are unguessable uuids, so there is no database lookup per image. Public URLs are not private: a photo of an
// unpublished wedding stays reachable to anyone who has its exact URL.
import { isPhotoKey, publicPhotoUrl } from "@/lib/photos";
import { serverPhotoMode } from "@/lib/photo-storage";
import { photoBucket } from "@/lib/r2";
import { supabaseEnv } from "@/lib/supabase/env";

export async function GET(_req: Request, ctx: RouteContext<"/p/[...key]">) {
  const key = (await ctx.params).key.join("/");
  if (!isPhotoKey(key)) return new Response("Not found", { status: 404 });

  if (serverPhotoMode() === "supabase") {
    const env = supabaseEnv();
    if (!env) return new Response("Photo storage is not set up", { status: 503 });
    return Response.redirect(publicPhotoUrl(key, "supabase", env.url), 308);
  }

  const bucket = await photoBucket();
  if (!bucket) return new Response("Photo storage is not set up", { status: 503 });
  const object = await bucket.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
