import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Wedding } from "../../lib/wedding";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});

const { sampleWeddings } = await import("../../lib/sample-wedding");
const { templates } = await import("../index");

const IDS = ["chameli"] as const;
const sample = (id: (typeof IDS)[number]) => sampleWeddings.find((w) => w.template === id) as Wedding;
const render = (id: (typeof IDS)[number], w: Wedding) => renderToStaticMarkup(createElement(templates[id].component, { wedding: w }));

describe.each(IDS)("%s", (id) => {
  it("renders the sample in both scripts, with the photo section", () => {
    const html = render(id, sample(id));
    expect(html).toContain("/samples/couple-cover.jpg");
    expect(html).toContain("/samples/g1-landscape.jpg");
    expect(html).toContain("Made with");
    expect(html).toContain("बाट बनाइएको");
    expect(html).toContain("मंसिर");
  });

  it("renders with empty photos, story and events, and hides the photo sections", () => {
    const base = sample(id);
    const bare: Wedding = { ...base, events: [], story: { en: "", ne: "" }, info: { title: "", body: "" }, photos: { cover: null, gallery: [] } };
    const html = render(id, bare);
    expect(html).toContain(base.couple.first.en);
    expect(html).not.toContain("/samples/");
    expect(html).not.toContain("<dialog");
    // and with no photos field at all, like the guest page of a wedding whose photos weren't loaded
    expect(() => render(id, { ...bare, photos: undefined })).not.toThrow();
  });

  it("copes with a date it can't read", () => {
    expect(() => render(id, { ...sample(id), date: { ad: "sometime in spring", bs: "" } })).not.toThrow();
  });
});

describe("colours", () => {
  it("keeps the swatch to the captain palette", () => {
    for (const id of IDS) for (const c of templates[id].swatch) expect(c.toLowerCase()).not.toMatch(/^#(f7f1e6|fbf6ec|f6f0e4|f4ede3|f9f5ee|faf6ec)$/);
  });
});
