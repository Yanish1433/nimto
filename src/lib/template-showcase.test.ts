import { describe, expect, it, vi } from "vitest";
import { sampleSlugFor, showcases } from "./template-showcase";

// next/font only works inside Next's build; the registry imports the template components.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Hind: font, Rozha_One: font, Martel: font };
});

const { templates } = await import("../templates");

describe("showcases", () => {
  it("covers every built template, with the registry's name and tier", () => {
    for (const t of Object.values(templates)) {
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

  it("has unique keys and real hex colours", () => {
    expect(new Set(showcases.map((s) => s.key)).size).toBe(showcases.length);
    for (const s of showcases) for (const w of s.swatches) expect(w.hex).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe("sampleSlugFor", () => {
  it("is undefined for a design that is not built", () => {
    expect(sampleSlugFor(undefined)).toBeUndefined();
  });
});
