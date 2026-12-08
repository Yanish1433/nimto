import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));
vi.mock("./r2", () => ({ photoBucket: vi.fn(async () => null) }));

import { photoStorage, serverPhotoMode, supabasePhotoStorage } from "./photo-storage";
import { photoKey } from "./photos";

const W = "0000a11c-0000-4000-8000-000000000001";
const P = "0000b0b0-0000-4000-8000-000000000002";

afterEach(() => vi.unstubAllEnvs());

describe("storage selection", () => {
  it("defaults to supabase", () => {
    vi.stubEnv("PHOTO_STORAGE", "");
    expect(serverPhotoMode()).toBe("supabase");
  });
  it("PHOTO_STORAGE=r2 selects r2, which is 'not set up' without a binding", async () => {
    vi.stubEnv("PHOTO_STORAGE", "r2");
    expect(serverPhotoMode()).toBe("r2");
    expect(await photoStorage({} as SupabaseClient)).toBeNull();
  });
  it("supabase mode always returns a storage", async () => {
    vi.stubEnv("PHOTO_STORAGE", "supabase");
    expect(await photoStorage({} as SupabaseClient)).not.toBeNull();
  });
});

describe("supabase storage", () => {
  it("builds the key, uploads without upsert, and gives the public url", async () => {
    const upload = vi.fn(async () => ({ error: null }));
    const remove = vi.fn(async () => ({ error: null }));
    const from = vi.fn(() => ({ upload, remove }));
    const storage = supabasePhotoStorage({ storage: { from } } as unknown as SupabaseClient, "https://abc.supabase.co");
    const key = photoKey(W, P, "webp");
    expect(key).toBe(`w/${W}/${P}.webp`);
    await storage.put(key, new ArrayBuffer(4), "image/webp");
    expect(from).toHaveBeenCalledWith("wedding-photos");
    expect(upload).toHaveBeenCalledWith(key, expect.any(ArrayBuffer), { contentType: "image/webp", upsert: false });
    await storage.remove(key);
    expect(remove).toHaveBeenCalledWith([key]);
    expect(storage.publicUrl(key)).toBe(`https://abc.supabase.co/storage/v1/object/public/wedding-photos/${key}`);
  });
  it("throws when the upload fails", async () => {
    const from = () => ({ upload: async () => ({ error: { message: "nope" } }) });
    const storage = supabasePhotoStorage({ storage: { from } } as unknown as SupabaseClient, undefined);
    await expect(storage.put("k", new ArrayBuffer(1), "image/webp")).rejects.toThrow();
  });
});
