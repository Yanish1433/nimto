import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config, middleware } from "../middleware";

// The client factory is mocked and fetch fails the test: nothing here reaches Supabase or the network.
vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));
const factory = vi.mocked(createServerClient);
const getClaims = vi.fn(async () => ({ data: null, error: null }));

const fetchSpy = vi.fn(() => {
  throw new Error("the middleware must not call the network in tests");
});

function request(host: string, path = "/") {
  return new NextRequest(`http://${host}${path}`, { headers: { host } });
}

beforeEach(() => {
  // Env present, so only the host decides whether a client is created.
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_dummy");
  vi.stubGlobal("fetch", fetchSpy);
  factory.mockReturnValue({ auth: { getClaims } } as unknown as ReturnType<typeof createServerClient>);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  factory.mockReset();
  getClaims.mockClear();
  fetchSpy.mockClear();
});

describe("middleware and Supabase", () => {
  it.each([
    ["ram-sita.localhost:3000", "/"],
    ["ram-sita.localhost:3000", "/login"],
    ["ram-sita.localhost:3000", "/dashboard"],
    ["nobody-here.localhost:3000", "/auth/confirm"],
  ])("a wedding host (%s%s) never creates a client", async (host, path) => {
    const res = await middleware(request(host, path));
    expect(factory).not.toHaveBeenCalled();
    expect(getClaims).not.toHaveBeenCalled();
    expect(res.headers.get("x-middleware-rewrite")).toContain(`/w/${host.split(".")[0]}`);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it.each(["evil.com", "admin.localhost:3000", "a.ram-sita.localhost:3000", "Bad_Host.localhost:3000"])(
    "an invalid host (%s) never creates a client and is 404",
    async (host) => {
      const res = await middleware(request(host, "/login"));
      expect(factory).not.toHaveBeenCalled();
      expect(res.status).toBe(404);
    },
  );

  it("/w/... on the app host is 404 without a client", async () => {
    const res = await middleware(request("localhost:3000", "/w/ram-sita"));
    expect(factory).not.toHaveBeenCalled();
    expect(res.status).toBe(404);
  });

  it("the app host refreshes the session (control: the mock does see calls)", async () => {
    const res = await middleware(request("localhost:3000", "/dashboard"));
    expect(factory).toHaveBeenCalledTimes(1);
    expect(getClaims).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("the app host skips the refresh without Supabase env", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const res = await middleware(request("localhost:3000", "/dashboard"));
    expect(factory).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
  });

  it("cookies written by a refresh reach the response, with the no-store headers", async () => {
    factory.mockImplementation((_url, _key, options) => {
      const auth = {
        async getClaims() {
          await options.cookies.setAll?.(
            [{ name: "sb-test-auth-token", value: "new", options: { path: "/" } }],
            { "Cache-Control": "private, no-store" },
          );
          return { data: null, error: null };
        },
      };
      return { auth } as unknown as ReturnType<typeof createServerClient>;
    });
    const res = await middleware(request("localhost:3000", "/dashboard"));
    expect(res.cookies.get("sb-test-auth-token")?.value).toBe("new");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each([
    ["getClaims throws", () => { throw new Error("auth unreachable"); }],
    ["getClaims rejects", async () => { throw new Error("auth unreachable"); }],
  ])("the app host still serves the page when %s", async (_name, impl) => {
    getClaims.mockImplementationOnce(impl as never);
    const res = await middleware(request("localhost:3000", "/"));
    expect(getClaims).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("the app host still serves the page when creating the client throws", async () => {
    factory.mockImplementationOnce(() => {
      throw new Error("bad cookie");
    });
    const res = await middleware(request("localhost:3000", "/dashboard"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("share card paths", () => {
  const matches = (path: string) => new RegExp(`^${config.matcher[0]}$`).test(path);

  it("rewrites a wedding's /og but leaves the card assets alone", () => {
    expect(matches("/og")).toBe(true);
    expect(matches("/og-cards/mangal.png")).toBe(false);
    expect(matches("/og-cards/fonts/lora.ttf")).toBe(false);
  });
});
