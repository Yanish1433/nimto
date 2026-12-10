import { getCloudflareContext } from "@opennextjs/cloudflare";
import { weddingUrl } from "./site";

// Drawing a card costs a lot of CPU, and Cloudflare's CDN does not keep what a Worker generates (the Worker runs in
// front of it). So the PNG is put in the Worker's own cache, which holds it as long as its s-maxage says.
// The price: a card cached before a wedding was unpublished can still be served at its old URL until then.

// The card's public address. Built from the slug the route was given, never from the request's host, so one
// wedding can never be answered with another's card. ?v= (it changes with every edit) is the only query kept.
export function ogCacheKey(slug: string, requestUrl: string): string {
  const key = new URL("/og", weddingUrl(slug));
  const v = new URL(requestUrl).searchParams.get("v");
  if (v) key.searchParams.set("v", v);
  return key.href;
}

type CardCache = {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
};

// null outside the Worker (`next dev`, `next start`, tests): getCloudflareContext throws there.
function workerCache(): { cache: CardCache; ctx: { waitUntil(promise: Promise<unknown>): void } } | null {
  try {
    const { ctx } = getCloudflareContext();
    const cache = (globalThis as unknown as { caches?: { default?: CardCache } }).caches?.default;
    return cache ? { cache, ctx } : null;
  } catch {
    return null;
  }
}

// The stored card, or a freshly drawn one. Only a response with an s-maxage is stored, so stand-ins are not.
// A cache failure is never a failed card.
export async function withCardCache(key: string, draw: () => Promise<Response>): Promise<Response> {
  const worker = workerCache();
  if (!worker) return draw();
  const { cache, ctx } = worker;
  try {
    const hit = await cache.match(key);
    // A copy: a cached response's headers are read-only, and Next may add its own.
    if (hit) return new Response(hit.body, hit);
  } catch (err) {
    console.error("Share card: cache read failed", err);
  }
  const response = await draw();
  if (response.headers.get("cache-control")?.includes("s-maxage")) {
    ctx.waitUntil(cache.put(key, response.clone()).catch((err) => console.error("Share card: cache write failed", err)));
  }
  return response;
}
