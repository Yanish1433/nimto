import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSupabaseServerClient, isReadonlyCookiesError, READONLY_COOKIES_MESSAGE } from "./server";

// Ties the "cookies are read-only during a page render" check to the installed Next, so an upgrade
// that renames or rewords the error turns this red instead of making page renders throw.
// The client factory and next/headers are mocked: no network.
vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn(() => ({})) }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const require = createRequire(import.meta.url);
// The JS exports the class; Next's .d.ts doesn't declare it, hence require with a typed shape.
const { ReadonlyRequestCookiesError } = require("next/dist/server/web/spec-extension/adapters/request-cookies") as {
  ReadonlyRequestCookiesError: new () => Error;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(createServerClient).mockClear();
});

describe("isReadonlyCookiesError", () => {
  it("matches Next's real ReadonlyRequestCookiesError", () => {
    expect(isReadonlyCookiesError(new ReadonlyRequestCookiesError())).toBe(true);
  });

  // Page renders use these pre-bundled runtimes, which carry their own copy of the class.
  it.each(["app-page.runtime.prod.js", "app-page-turbo.runtime.prod.js"])(
    "the production runtime %s throws the same message",
    (file) => {
      const source = readFileSync(require.resolve(`next/dist/compiled/next-server/${file}`), "utf8");
      expect(source).toContain(READONLY_COOKIES_MESSAGE);
    },
  );

  it("does not match other errors", () => {
    expect(isReadonlyCookiesError(new Error("network down"))).toBe(false);
    expect(isReadonlyCookiesError("Cookies can only be modified in a Server Action or Route Handler")).toBe(false);
  });
});

describe("createSupabaseServerClient setAll", () => {
  async function setAllWith(set: () => void) {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_dummy");
    vi.mocked(cookies).mockResolvedValue({ getAll: () => [], set } as unknown as Awaited<ReturnType<typeof cookies>>);
    await createSupabaseServerClient();
    const options = vi.mocked(createServerClient).mock.calls[0][2] as { cookies: { setAll: (c: unknown[], h: object) => void } };
    return () => options.cookies.setAll([{ name: "sb", value: "v", options: {} }], {});
  }

  it("drops the write when Next says cookies are read-only (page render)", async () => {
    const run = await setAllWith(() => {
      throw new ReadonlyRequestCookiesError();
    });
    expect(run).not.toThrow();
  });

  it("rethrows any other error", async () => {
    const run = await setAllWith(() => {
      throw new Error("something else");
    });
    expect(run).toThrow("something else");
  });
});
