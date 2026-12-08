import { describe, expect, it, vi } from "vitest";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font };
});

const { templates, pickerTemplates, DEFAULT_TEMPLATE } = await import("./index");
const Dabu = (await import("./dabu/Dabu")).default;
const Sindoor = (await import("./sindoor/Sindoor")).default;

describe("template registry", () => {
  it("has no premium template", () => {
    for (const t of Object.values(templates)) expect(t.premium, t.id).toBe(false);
  });
  it("offers exactly Dabu, Chameli and Gulab Arch in the picker, none premium", () => {
    expect(pickerTemplates.map((t) => t.id)).toEqual(["dabu", "chameli", "gulab"]);
    expect(pickerTemplates.every((t) => !t.premium && !t.hidden)).toBe(true);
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
  });
});
