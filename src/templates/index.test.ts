import { describe, expect, it, vi } from "vitest";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});

const { templates, pickerTemplates, DEFAULT_TEMPLATE } = await import("./index");
const Dabu = (await import("./dabu/Dabu")).default;
const Sindoor = (await import("./sindoor/Sindoor")).default;
const Mangal = (await import("./mangal/Mangal")).default;
const Lokta = (await import("./lokta/Lokta")).default;
const Mithila = (await import("./mithila/Mithila")).default;
const Paubha = (await import("./paubha/Paubha")).default;

describe("template registry", () => {
  it("has four premium templates: Mangal, Lokta, Mithila and Paubha", () => {
    expect(Object.values(templates).filter((t) => t.premium).map((t) => t.id)).toEqual(["mangal", "lokta", "mithila", "paubha"]);
  });
  it("offers Dabu, Chameli and Gulab Arch free, then Mangal, Lokta, Mithila and Paubha as premium, in the picker", () => {
    expect(pickerTemplates.map((t) => t.id)).toEqual(["dabu", "chameli", "gulab", "mangal", "lokta", "mithila", "paubha"]);
    expect(pickerTemplates.every((t) => !t.hidden)).toBe(true);
    expect(pickerTemplates.filter((t) => t.premium).map((t) => t.id)).toEqual(["mangal", "lokta", "mithila", "paubha"]);
  });
  it("keeps Sindoor renderable but out of the picker, and defaults new weddings to Chameli", () => {
    expect(templates.sindoor.hidden).toBe(true);
    expect(pickerTemplates.some((t) => t.id === "sindoor")).toBe(false);
    expect(DEFAULT_TEMPLATE).toBe("chameli");
  });
  it("keys every entry by its own id", () => {
    for (const [key, t] of Object.entries(templates)) {
      expect(t.id).toBe(key);
      expect(t.name.length).toBeGreaterThan(0);
    }
  });
  it("points each id at its own template component", () => {
    expect(templates.sindoor.component).toBe(Sindoor);
    expect(templates.dabu.component).toBe(Dabu);
    expect(templates.mangal.component).toBe(Mangal);
    expect(templates.lokta.component).toBe(Lokta);
    expect(templates.mithila.component).toBe(Mithila);
    expect(templates.paubha.component).toBe(Paubha);
  });
});
