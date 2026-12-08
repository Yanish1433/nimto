import { describe, expect, it } from "vitest";
import { canAddGallery, fitSize, galleryCap, inRange, isPhotoKey, photoKey, photoMode, pickQuality, publicPhotoUrl, sniffImage, TARGET_BYTES } from "./photos";

const W = "0000a11c-0000-4000-8000-000000000001";
const P = "0000b0b0-0000-4000-8000-000000000002";

describe("fitSize", () => {
  it("scales the longest edge down to 1600 and keeps the ratio", () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitSize(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });
  it("never enlarges", () => {
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitSize(1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });
  it("keeps at least one pixel and survives bad input", () => {
    expect(fitSize(10000, 1)).toEqual({ width: 1600, height: 1 });
    expect(fitSize(0, 5)).toEqual({ width: 1, height: 1 });
  });
});

describe("pickQuality", () => {
  it("takes the first quality that fits the target", async () => {
    expect(await pickQuality((q) => (q <= 0.65 ? TARGET_BYTES : 900_000))).toBe(0.65);
  });
  it("falls back to the lowest step", async () => {
    expect(await pickQuality(() => 5_000_000)).toBe(0.45);
  });
});

describe("gallery cap", () => {
  it("is none when free and 10 when paid", () => {
    expect(galleryCap(false)).toBe(1);
    expect(galleryCap(true)).toBe(10);
  });
  it("allows 1 gallery photo when free, refuses the 2nd; allows the 10th and refuses the 11th when paid", () => {
    expect(canAddGallery(0, false)).toBe(true);
    expect(canAddGallery(1, false)).toBe(false);
    expect(canAddGallery(9, true)).toBe(true);
    expect(canAddGallery(10, true)).toBe(false);
  });
});

describe("photo addresses", () => {
  const key = `w/${W}/${P}.webp`;
  it("points at Supabase Storage in supabase mode", () => {
    expect(publicPhotoUrl(key, "supabase", "https://abc.supabase.co/")).toBe(`https://abc.supabase.co/storage/v1/object/public/wedding-photos/${key}`);
  });
  it("uses the app's own /p/ route in r2 mode or without a project", () => {
    expect(publicPhotoUrl(key, "r2", "https://abc.supabase.co")).toBe(`/p/${key}`);
    expect(publicPhotoUrl(key, "supabase", undefined)).toBe(`/p/${key}`);
  });
  it("defaults to supabase and only an exact r2 selects r2", () => {
    expect(photoMode(undefined)).toBe("supabase");
    expect(photoMode("nonsense")).toBe("supabase");
    expect(photoMode("r2")).toBe("r2");
  });
});

describe("keys", () => {
  it("round-trips and rejects anything else", () => {
    const key = photoKey(W, P, "webp");
    expect(key).toBe(`w/${W}/${P}.webp`);
    expect(isPhotoKey(key)).toBe(true);
    expect(isPhotoKey(photoKey(W, P, "jpg"))).toBe(true);
    for (const bad of [`w/${W}/${P}.png`, `w/${W}/../${P}.webp`, `x/${W}/${P}.webp`, `w/${W}/${P}.webp/x`, "w/a/b.webp"])
      expect(isPhotoKey(bad)).toBe(false);
  });
});

describe("sniffImage and inRange", () => {
  it("reads WebP and JPEG by magic bytes only", () => {
    const webp = new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")]);
    expect(sniffImage(webp)?.ext).toBe("webp");
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.type).toBe("image/jpeg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(sniffImage(new Uint8Array([]))).toBeNull();
  });
  it("accepts whole numbers 1..4000", () => {
    expect([1, 4000].every(inRange)).toBe(true);
    expect([0, 4001, 1.5, "10", NaN, null].some(inRange)).toBe(false);
  });
});

describe("middleware matcher", () => {
  it("leaves /p/ photo files alone on every host but still covers other paths", async () => {
    const { config } = await import("../middleware");
    const re = new RegExp(`^${config.matcher[0]}$`);
    expect(re.test(`/p/w/${W}/${P}.webp`)).toBe(false);
    expect(re.test("/")).toBe(true);
    expect(re.test("/pricing")).toBe(true);
    expect(re.test("/api/photos")).toBe(true);
  });
});
