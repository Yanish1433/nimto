import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import { claimWedding } from "./actions";

// Supabase, redirect and revalidate are mocked: nothing here reaches a real client or the network.
vi.mock("../../lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
}));
const createClient = vi.mocked(createSupabaseServerClient);

const WID = "11111111-1111-4111-8111-111111111111";

function fakeClient({ user = true, createError = null as object | null, templateError = null as object | null } = {}) {
  const rpc = vi.fn(async (name: string) =>
    name === "create_wedding" ? { data: createError ? null : WID, error: createError } : { data: null, error: templateError },
  );
  createClient.mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: user ? { id: "u1" } : null } }) },
    rpc,
  } as never);
  return rpc;
}

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

const claim = (fields: Record<string, string>) => claimWedding({ status: "idle" }, form({ subdomain: "ram-hari", ...fields }));

describe("claimWedding with a picked design", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://supabase.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("creates the wedding, applies the design and opens the editor", async () => {
    const rpc = fakeClient();
    await expect(claim({ design: "gulab" })).rejects.toThrow("REDIRECT /dashboard/w/ram-hari?design=gulab&claimed=1");
    expect(rpc.mock.calls).toEqual([
      ["create_wedding", { subdomain: "ram-hari" }],
      ["set_wedding_template", { p_wedding: WID, p_template: "gulab" }],
    ]);
  });

  it("applies a premium design when the database allows it (a premium account's new wedding is paid)", async () => {
    const rpc = fakeClient();
    await expect(claim({ design: "mangal" })).rejects.toThrow("design=mangal&claimed=1");
    expect(rpc).toHaveBeenCalledWith("set_wedding_template", { p_wedding: WID, p_template: "mangal" });
  });

  it.each([
    ["a locked premium design", { code: "P0001" }],
    ["any other failure", { code: "XX000" }],
  ])("keeps the new wedding when the design is refused: %s", async (_name, templateError) => {
    fakeClient({ templateError });
    // Not an error state: the couple must not be asked to claim the address again.
    await expect(claim({ design: "mangal" })).rejects.toThrow("REDIRECT /dashboard/w/ram-hari?design=mangal&claimed=1");
  });

  it.each(["", "sindoor", "nope", "mangal&next=//evil.com"])("ignores the design %j", async (design) => {
    const rpc = fakeClient();
    await expect(claim({ design })).resolves.toEqual({ status: "claimed", subdomain: "ram-hari" });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("does not touch a design when the claim fails", async () => {
    const rpc = fakeClient({ createError: { code: "23505" } });
    await expect(claim({ design: "gulab" })).resolves.toMatchObject({ status: "error" });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("sends a signed-out claim to sign-in with the design", async () => {
    const rpc = fakeClient({ user: false });
    await expect(claim({ design: "gulab" })).rejects.toThrow(`REDIRECT /login?next=${encodeURIComponent("/dashboard?design=gulab")}`);
    expect(rpc).not.toHaveBeenCalled();
  });
});
