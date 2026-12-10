import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabasePublicClient } from "./supabase/server";
import { getWeddingBySlug } from "./wedding";

// The Supabase client is mocked: no test here reaches a real client or the network.
vi.mock("./supabase/server", () => ({ createSupabasePublicClient: vi.fn() }));
const createClient = vi.mocked(createSupabasePublicClient);

// A stand-in for client.from("weddings").select(...).eq(...).eq(...).maybeSingle() that resolves to `result`.
function clientReturning(result: { data: unknown; error: { message: string } | null }) {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => result };
  return { from: () => query } as unknown as ReturnType<typeof createSupabasePublicClient>;
}

// No Supabase env and a fetch that fails the test if anything calls it: samples only, no network.
const fetchSpy = vi.fn(() => {
  throw new Error("getWeddingBySlug must not call the network without Supabase env");
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  vi.stubGlobal("fetch", fetchSpy);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchSpy.mockClear();
  createClient.mockReset();
});

describe("getWeddingBySlug", () => {
  it("returns the sample wedding for ram-sita", async () => {
    const wedding = await getWeddingBySlug("ram-sita");
    expect(wedding?.slug).toBe("ram-sita");
    expect(wedding?.couple.first.en).toBe("Ram");
    expect(wedding?.events).toHaveLength(3);
    expect(wedding?.template).toBe("sindoor");
  });
  it("returns the Dabu sample wedding for sujan-anjali", async () => {
    const wedding = await getWeddingBySlug("sujan-anjali");
    expect(wedding?.slug).toBe("sujan-anjali");
    expect(wedding?.template).toBe("dabu");
    expect(wedding?.couple.first.ne).toBe("सुजन");
    expect(wedding?.events).toHaveLength(3);
  });
  it("returns the Chameli and Gulab Arch sample weddings", async () => {
    expect((await getWeddingBySlug("bikash-sarita"))?.template).toBe("chameli");
    expect((await getWeddingBySlug("rohan-prerana"))?.template).toBe("gulab");
  });
  it("returns the Mangal sample, and no other sample carries the Mangal-only fields", async () => {
    const mangal = await getWeddingBySlug("aryan-riya");
    expect(mangal?.template).toBe("mangal");
    expect(mangal?.contacts?.length).toBeGreaterThan(0);
    for (const slug of ["ram-sita", "sujan-anjali", "bikash-sarita", "rohan-prerana"]) {
      const w = await getWeddingBySlug(slug);
      expect([w?.groomParents, w?.brideParents, w?.families, w?.contacts], slug).toEqual([undefined, undefined, undefined, undefined]);
    }
  });
  it("returns the Lokta sample", async () => {
    const lokta = await getWeddingBySlug("sabin-elina-demo");
    expect(lokta?.template).toBe("lokta");
    expect(lokta?.contacts?.length).toBeGreaterThan(0);
  });
  it("returns the Mithila sample", async () => {
    const mithila = await getWeddingBySlug("nabin-asmita-demo");
    expect(mithila?.template).toBe("mithila");
    expect(mithila?.contacts?.length).toBeGreaterThan(0);
  });
  it("returns the Paubha sample", async () => {
    const paubha = await getWeddingBySlug("rojan-pema-demo");
    expect(paubha?.template).toBe("paubha");
    expect(paubha?.contacts?.length).toBeGreaterThan(0);
  });
  it("returns null for an unknown slug", async () => {
    expect(await getWeddingBySlug("nobody-here")).toBeNull();
    expect(await getWeddingBySlug("")).toBeNull();
  });
  it("never calls the network without Supabase env", async () => {
    expect(await getWeddingBySlug("ram-sita")).not.toBeNull();
    expect(await getWeddingBySlug("someone-else")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("getWeddingBySlug with Supabase env", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  });

  it("throws a Supabase error instead of returning null", async () => {
    createClient.mockReturnValue(clientReturning({ data: null, error: { message: "boom" } }));
    await expect(getWeddingBySlug("hari-gita")).rejects.toThrow('Could not load wedding "hari-gita": boom');
    expect(createClient).toHaveBeenCalledTimes(1);
  });

  it("never creates a client for an invalid slug", async () => {
    for (const slug of ["", "ab", "Hari-Gita", "-hari", "hari--gita", "a".repeat(41), "hari.gita"]) {
      expect(await getWeddingBySlug(slug)).toBeNull();
    }
    expect(createClient).not.toHaveBeenCalled();
  });

  it("serves the samples without creating a client", async () => {
    expect((await getWeddingBySlug("ram-sita"))?.slug).toBe("ram-sita");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("returns null when no published wedding matches", async () => {
    createClient.mockReturnValue(clientReturning({ data: null, error: null }));
    expect(await getWeddingBySlug("nobody-yet")).toBeNull();
  });

  it("maps a published wedding", async () => {
    const row = {
      subdomain: "hari-gita", template: "dabu",
      couple_first_en: "Hari", couple_first_ne: "हरि", couple_second_en: "Gita", couple_second_ne: "गीता",
      date_ad: null, date_bs: null, city: "Pokhara", venue: null, map_url: null, events: [], sections: [],
    };
    createClient.mockReturnValue(clientReturning({ data: row, error: null }));
    const wedding = await getWeddingBySlug("hari-gita");
    expect(wedding?.template).toBe("dabu");
    expect(wedding?.couple.second.ne).toBe("गीता");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
