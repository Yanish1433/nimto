import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getWeddingBySlug } from "./wedding";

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
  it("returns null for an unknown slug", async () => {
    expect(await getWeddingBySlug("nobody-here")).toBeNull();
    expect(await getWeddingBySlug("")).toBeNull();
  });
  it("never calls the network without Supabase env", async () => {
    expect(await getWeddingBySlug("ram-sita")).not.toBeNull();
    expect(await getWeddingBySlug("someone-else")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
