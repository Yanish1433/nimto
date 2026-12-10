import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { sampleSlugFor, showcases } from "./template-showcase";

// next/font only works inside Next's build; the registry imports the template components.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});

const { templates } = await import("../templates");

describe("showcases", () => {
  it("covers every built template, with the registry's name and tier", () => {
    // Paubha has no showcase yet: the marketing commit that follows adds it and removes this filter.
    for (const t of Object.values(templates).filter((x) => x.id !== "paubha")) {
      const s = showcases.find((x) => x.templateId === t.id);
      expect(s, t.id).toBeDefined();
      expect(s?.name).toBe(t.name);
      expect(s?.premium).toBe(t.premium);
    }
  });

  it("has a live sample for every built template", () => {
    for (const s of showcases.filter((x) => x.templateId)) {
      expect(sampleSlugFor(s.templateId), s.key).toBeTruthy();
    }
  });

  it("marks Mangal, Lokta and Mithila premium and keeps every other design free", () => {
    expect(showcases.filter((s) => s.premium).map((s) => s.key)).toEqual(["mangal", "lokta", "mithila"]);
  });

  it("has unique keys and real hex colours", () => {
    expect(new Set(showcases.map((s) => s.key)).size).toBe(showcases.length);
    for (const s of showcases) for (const w of s.swatches) expect(w.hex).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe("showcase images", () => {
  // The pages render <picture> with an AVIF source and a WebP fallback; both must ship in public/.
  const free = showcases;
  const ships = (src: string) => ["avif", "webp"].every((ext) => existsSync(join(process.cwd(), "public", `${src}.${ext}`)));

  it("ships each showcase's phone shot as AVIF and WebP", () => {
    for (const s of free) expect(ships(s.shot), s.shot).toBe(true);
  });

  it("ships a laptop shot for every built template, as /templates shows one", () => {
    for (const s of free.filter((x) => x.templateId)) {
      expect(ships(`/marketing/${s.key}-laptop`), s.key).toBe(true);
    }
  });
});

describe("sampleSlugFor", () => {
  it("is undefined for a design that is not built", () => {
    expect(sampleSlugFor(undefined)).toBeUndefined();
  });
});
