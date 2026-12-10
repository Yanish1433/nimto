import { ImageResponse } from "next/og";
import { ogAsset } from "../../../../lib/og-asset";
import { ogCacheKey, withCardCache } from "../../../../lib/og-cache";
import { getWeddingBySlug, type Wedding } from "../../../../lib/wedding";
import { ogCardFor } from "../../../../templates/og";
import { DATE_FONT, OG_SIZE, type OgCard } from "../../../../templates/og/card";
import { genericCard } from "../../../../templates/og/generic";

// The share image of one wedding, in its template's look, at <slug>.<root>/og (the middleware rewrites that here).
// A route handler and not opengraph-image.tsx: that file's URL carries the internal /w/<slug> path, which is a 404
// on every public host. page.tsx points og:image here, with ?v= so apps refetch after an edit.
//
// getWeddingBySlug asks Supabase with the anon key, so row-level security decides: only a published wedding comes
// back. Anything else, or a failure, gets the plain Nimto card.
const CARD_CACHE = "public, max-age=3600, s-maxage=86400";
// A stand-in must not stick: the wedding may be published, or the failure over, a moment later.
const FALLBACK_CACHE = "public, max-age=60";

// The image is rendered here in full, not streamed, so a failure can still be answered with another card.
async function png(image: ImageResponse, cache: string): Promise<Response> {
  const body = await image.arrayBuffer();
  return new Response(body, { headers: { "content-type": "image/png", "content-length": String(body.byteLength), "cache-control": cache } });
}

async function templateCard(wedding: Wedding, card: OgCard, requestUrl: string): Promise<Response> {
  const [background, names, dates] = await Promise.all(
    [card.background, card.font.file, DATE_FONT.file].map((path) => ogAsset(path, requestUrl)),
  );
  const src = `data:image/png;base64,${Buffer.from(background).toString("base64")}`;
  const fonts = [
    { name: card.font.name, data: names, weight: 400 as const, style: "normal" as const },
    { name: DATE_FONT.name, data: dates, weight: 400 as const, style: "normal" as const },
  ];
  return png(new ImageResponse(card.render(wedding, src), { ...OG_SIZE, fonts }), CARD_CACHE);
}

async function drawCard(slug: string, requestUrl: string): Promise<Response> {
  let wedding: Wedding | null = null;
  try {
    wedding = await getWeddingBySlug(slug);
  } catch (err) {
    console.error("Share card: could not load the wedding", err);
  }
  const card = wedding ? ogCardFor(wedding.template) : undefined;
  if (wedding && card) {
    try {
      return await templateCard(wedding, card, requestUrl);
    } catch (err) {
      console.error("Share card: could not draw the template card", err);
      return png(new ImageResponse(genericCard(wedding), OG_SIZE), FALLBACK_CACHE);
    }
  }
  return png(new ImageResponse(genericCard(wedding), OG_SIZE), wedding ? CARD_CACHE : FALLBACK_CACHE);
}

export async function GET(request: Request, { params }: RouteContext<"/w/[slug]/og">) {
  const { slug } = await params;
  return withCardCache(ogCacheKey(slug, request.url), () => drawCard(slug, request.url));
}
