import { getCloudflareContext } from "@opennextjs/cloudflare";

// The part of Cloudflare's R2 bucket the app uses. The binding is named PHOTOS (wrangler.jsonc).
export type PhotoBucket = {
  put(key: string, value: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; httpEtag: string; httpMetadata?: { contentType?: string } } | null>;
  delete(key: string): Promise<void>;
};

// null when there is no binding: `next dev` without the Cloudflare dev setup, tests, the boot check.
// getCloudflareContext throws there, so the throw is the "not set up" answer, never a crash.
export async function photoBucket(): Promise<PhotoBucket | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return ((env as unknown as { PHOTOS?: PhotoBucket }).PHOTOS) ?? null;
  } catch {
    return null;
  }
}
