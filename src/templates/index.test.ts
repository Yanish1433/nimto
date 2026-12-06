import { describe, expect, it, vi } from "vitest";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Hind: font, Rozha_One: font, Martel: font };
});

const { templates } = await import("./index");
const Dabu = (await import("./dabu/Dabu")).default;
const Sindoor = (await import("./sindoor/Sindoor")).default;

describe("template registry", () => {
  it("marks Dabu premium and Sindoor free", () => {
    expect(templates.dabu.premium).toBe(true);
    expect(templates.sindoor.premium).toBe(false);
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
