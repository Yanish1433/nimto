// Serves a photo from R2. Chosen over a public bucket URL so there is no extra domain or CORS to set up and
// the same URL works on every host. Keys are unguessable uuids, so there is no database lookup per image;
// the cost is that a photo of an unpublished wedding stays reachable to anyone who has its exact URL.
import { isPhotoKey } from "@/lib/photos";
import { photoBucket } from "@/lib/r2";

export async function GET(_req: Request, ctx: RouteContext<"/p/[...key]">) {
  const key = (await ctx.params).key.join("/");
  if (!isPhotoKey(key)) return new Response("Not found", { status: 404 });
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
