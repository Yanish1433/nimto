import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../lib/sample-wedding";
import type { Wedding, WeddingPhoto } from "../lib/wedding";
import { coverSlot, gallerySlot, PHOTO_SLOTS } from "./photo-slots";
import Framed from "./shared/Framed";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});
const { pickerTemplates, templates } = await import("./index");

const photo: WeddingPhoto = { url: "/c.jpg", width: 1000, height: 1340 };
// eslint-disable-next-line @next/next/no-img-element
const img = <img src="/c.jpg" alt="" width={1000} height={1340} />;
const html = (p: WeddingPhoto, own = false) => renderToStaticMarkup(<Framed photo={p} own={own}>{img}</Framed>);

describe("Framed", () => {
  it("leaves an unframed photo's markup byte for byte", () => {
    expect(html(photo)).toBe(renderToStaticMarkup(img));
    expect(html(photo, true)).toBe(renderToStaticMarkup(img));
  });
  it("positions without a wrapper, and clips when zoomed", () => {
    expect(html({ ...photo, framing: { x: 0.2, y: 0.3, zoom: 1 } })).toContain('style="object-position:20% 30%"');
    expect(html({ ...photo, framing: { x: 0.2, y: 0.3, zoom: 1 } })).not.toContain("tp-clip");
    const zoomed = html({ ...photo, framing: { x: 0.2, y: 0.3, zoom: 2 } });
    expect(zoomed).toMatch(/<span class="tp-clip"><img [^>]*scale:2/);
  });
  it("limits only very wide or tall pictures in a slot of their own ratio", () => {
    expect(html({ url: "/c.jpg", width: 4000, height: 800 }, true)).toContain("aspect-ratio:2;object-fit:cover");
    expect(html({ url: "/c.jpg", width: 800, height: 4000 }, true)).toContain("aspect-ratio:0.5625;object-fit:cover");
    expect(html({ url: "/c.jpg", width: 4000, height: 800 })).not.toContain("style");
  });
});

describe("every template", () => {
  const wedding = (id: string, framing?: WeddingPhoto["framing"]): Wedding => {
    const p = { ...photo, ...(framing && { framing }) };
    return { ...sampleWeddings[0], template: id as Wedding["template"], photos: { cover: p, gallery: [{ ...p, url: "/g.jpg" }] } };
  };
  it.each(pickerTemplates.map((t) => t.id))("%s has a slot shape and frames cover and gallery", (id) => {
    expect(PHOTO_SLOTS[id]).toBeDefined();
    const Template = templates[id].component;
    const framed = renderToStaticMarkup(<Template wedding={wedding(id, { x: 0.1, y: 0.9, zoom: 2 })} preview />);
    expect(framed.match(/class="tp-clip"/g)).toHaveLength(2);
    const plain = renderToStaticMarkup(<Template wedding={wedding(id)} preview />);
    expect(plain).not.toContain("tp-clip");
    expect(plain).not.toContain("object-position:");
  });
});

describe("slot shapes", () => {
  it("uses the design's cover shape, or the photo's own within limits", () => {
    expect(coverSlot("dabu", photo).aspect).toBe(3 / 4);
    expect(coverSlot("paubha", photo).aspect).toBeCloseTo(1000 / 1340);
    expect(coverSlot("paubha", { width: 4000, height: 800 }).aspect).toBe(2);
    expect(coverSlot("unknown", photo).aspect).toBe(3 / 4);
  });
  it("follows the gallery layout: a wide tile first, then pairs", () => {
    expect(gallerySlot("dabu", 0, 3).aspect).toBeCloseTo(350 / 192);
    expect(gallerySlot("dabu", 1, 3).aspect).toBeCloseTo(169 / 192);
    expect(gallerySlot("dabu", 0, 2).aspect).toBeCloseTo(169 / 396); // two tall tiles
    for (const { id } of pickerTemplates) for (let n = 1; n <= 10; n++) for (let i = 0; i < n; i++) expect(gallerySlot(id, i, n).aspect).toBeGreaterThan(0.3);
  });
});
