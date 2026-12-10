import { getCloudflareContext } from "@opennextjs/cloudflare";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ogCacheKey, withCardCache } from "./og-cache";

vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: vi.fn() }));
const context = vi.mocked(getCloudflareContext);

const card = (cache: string, body = "png") => new Response(body, { headers: { "cache-control": cache } });
const KEPT = "public, max-age=3600, s-maxage=86400";

function onWorker(stored?: Response) {
  const cache = { match: vi.fn(async () => stored), put: vi.fn(async () => {}) };
  const waitUntil = vi.fn();
  context.mockReturnValue({ ctx: { waitUntil } } as unknown as ReturnType<typeof getCloudflareContext>);
  vi.stubGlobal("caches", { default: cache });
  return { cache, waitUntil };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  context.mockReset();
});

describe("share card cache key", () => {
  it("is the wedding's public /og address with ?v=, whatever host the request carries", () => {
    vi.stubEnv("NEXT_PUBLIC_ROOT_DOMAIN", "yanish.com.np");
    expect(ogCacheKey("aryan-riya", "http://localhost:3000/og?v=1-5&x=junk")).toBe("https://aryan-riya.yanish.com.np/og?v=1-5");
    expect(ogCacheKey("ram-sita", "http://localhost:3000/og?v=1-5")).not.toBe(ogCacheKey("aryan-riya", "http://localhost:3000/og?v=1-5"));
    expect(ogCacheKey("aryan-riya", "http://localhost:3000/og?v=1-6")).not.toBe(ogCacheKey("aryan-riya", "http://localhost:3000/og?v=1-5"));
  });
});

describe("share card cache", () => {
  it("just draws outside the Worker, without touching any cache", async () => {
    const match = vi.fn();
    vi.stubGlobal("caches", { default: { match } });
    context.mockImplementation(() => {
      throw new Error("no Cloudflare context");
    });
    expect(await (await withCardCache("k", async () => card(KEPT))).text()).toBe("png");
    expect(match).not.toHaveBeenCalled();
  });

  it("serves a stored card without drawing", async () => {
    onWorker(card(KEPT, "stored"));
    const draw = vi.fn(async () => card(KEPT));
    expect(await (await withCardCache("k", draw)).text()).toBe("stored");
    expect(draw).not.toHaveBeenCalled();
  });

  it("stores a drawn card, but not a stand-in", async () => {
    const { cache, waitUntil } = onWorker();
    expect(await (await withCardCache("k", async () => card(KEPT))).text()).toBe("png");
    expect(cache.put).toHaveBeenCalledWith("k", expect.any(Response));
    expect(waitUntil).toHaveBeenCalledOnce();

    cache.put.mockClear();
    await withCardCache("k", async () => card("public, max-age=60"));
    expect(cache.put).not.toHaveBeenCalled();
  });
});
