import { getCloudflareContext } from "@opennextjs/cloudflare";

type Assets = { fetch(input: URL): Promise<Response> };

// The ASSETS binding on Cloudflare; undefined elsewhere (`next dev`, `next start`, tests). The sync form of
// getCloudflareContext only reads what the Worker set up: the async form would start wrangler under `next dev`.
function assetsBinding(): Assets | undefined {
  try {
    return (getCloudflareContext().env as unknown as { ASSETS?: Assets }).ASSETS;
  } catch {
    return undefined;
  }
}

// A file from public/. On the Worker it comes straight from the static assets: a fetch to our own host would go
// out to the internet and back (global_fetch_strictly_public). Elsewhere the running server is asked for it.
export async function ogAsset(path: string, requestUrl: string): Promise<ArrayBuffer> {
  const url = new URL(path, requestUrl);
  const assets = assetsBinding();
  const res = assets ? await assets.fetch(url) : await fetch(url);
  if (!res.ok) throw new Error(`Share card asset ${path}: ${res.status}`);
  return res.arrayBuffer();
}
