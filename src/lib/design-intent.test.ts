import { describe, expect, it, vi } from "vitest";
import { PICKER_IDS } from "../templates/picker-ids";
import { dashboardPath, editorPath, loginPath, parseDesign, pickedDesign } from "./design-intent";
import { safeNext } from "./safe-next";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});

const { pickerTemplates } = await import("../templates");

// What the login page would actually redirect to, reading the link the way the app does.
function landsOn(login: string): string {
  const url = new URL(login, "http://nimto.invalid");
  expect(url.pathname).toBe("/login");
  expect([...url.searchParams.keys()]).toEqual(["next"]);
  return safeNext(url.searchParams.get("next"));
}

describe("parseDesign", () => {
  it("accepts every design the picker offers", () => {
    for (const t of pickerTemplates) expect(parseDesign(t.id)).toBe(t.id);
    expect(pickerTemplates.map((t) => t.id)).toEqual([...PICKER_IDS]);
  });

  it("knows each one's name and whether it is premium, as the templates do", () => {
    for (const t of pickerTemplates) expect(pickedDesign(t.id)).toEqual({ id: t.id, name: t.name, premium: t.premium });
  });

  it.each(["sindoor", "janti", "", "Mangal", "mangal ", "mangal&next=//evil.com", "//evil.com", "toString", "__proto__"])(
    "ignores %j",
    (value) => {
      expect(parseDesign(value)).toBeNull();
      expect(pickedDesign(value)).toBeNull();
    },
  );

  it("ignores anything that is not a single string", () => {
    for (const value of [undefined, null, 1, {}, [], ["mangal"], ["mangal", "gulab"]]) expect(parseDesign(value)).toBeNull();
  });
});

describe("paths", () => {
  it("carries only a known id", () => {
    expect(dashboardPath("gulab")).toBe("/dashboard?design=gulab");
    expect(dashboardPath("sindoor")).toBe("/dashboard");
    expect(dashboardPath("gulab&next=//evil.com")).toBe("/dashboard");
    expect(editorPath("ram-hari", "mangal")).toBe("/dashboard/w/ram-hari?design=mangal");
    expect(editorPath("ram-hari", "mangal", true)).toBe("/dashboard/w/ram-hari?design=mangal&claimed=1");
    expect(editorPath("ram-hari", "nope", true)).toBe("/dashboard/w/ram-hari");
    expect(editorPath("a?b&c", "gulab")).toBe("/dashboard/w/a%3Fb%26c?design=gulab");
  });

  it("keeps the whole path through sign-in", () => {
    expect(landsOn(loginPath(dashboardPath("mangal")))).toBe("/dashboard?design=mangal");
    expect(landsOn(loginPath(editorPath("ram-hari", "mangal", true)))).toBe("/dashboard/w/ram-hari?design=mangal&claimed=1");
  });

  it.each(["//evil.com", "/\\evil.com", "/%2e%2e/", "https://evil.com", "/.//evil.com"])("sends %j to the dashboard", (next) => {
    expect(landsOn(loginPath(next))).toBe("/dashboard");
  });

  it("drops a design value that tries to add a second next", () => {
    expect(landsOn(loginPath(dashboardPath("mangal&next=//evil.com")))).toBe("/dashboard");
    expect(landsOn(loginPath("/dashboard?design=mangal&next=//evil.com"))).toMatch(/^\/dashboard\?/);
  });
});
