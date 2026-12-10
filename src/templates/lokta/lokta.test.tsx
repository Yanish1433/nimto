import { existsSync, readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Great_Vibes: font };
});

const Lokta = (await import("./Lokta")).default;
const base = sampleWeddings.find((w) => w.template === "lokta") as Wedding;
const render = (w: Wedding) => renderToStaticMarkup(<Lokta wedding={w} preview />);

describe("Lokta", () => {
  it("renders the card in Nepali first, with the names in script, then the sections", () => {
    const html = render(base);
    expect(html).toContain('data-lang="ne"');
    expect(html).toContain("शुभ विवाह");
    expect(html).toContain("विवाहको पावन अवसरमा");
    expect(html).toContain("Sabin");
    expect(html).toContain("Elina");
    expect(html).toContain("सुपुत्र: श्री दीपक");
    expect(html).toContain("सुपुत्री: श्री अनिल");
    expect(html).toContain("शुभ विवाह: सोमबार, १० फागुन २०८३");
    expect(html).toContain("Wedding: Monday, 22 February 2027");
    expect(html).toContain("समय: दिउँसो २:०० बजे देखि");
    expect(html).toContain("स्वागतकर्ता: श्रेष्ठ तथा तुलाधर परिवार");
    expect(html).toContain("lkp-events");
    expect(html).toContain("tp-grid");
    expect(html).toContain("https://maps.google.com");
    expect(html).toContain("RSVP opens soon");
    expect(html.match(/class="lkp-diyo[ "]/g)).toHaveLength(9);
  });

  it("loads only the roof and the lamp at once, every image with a size, and every art file exists", () => {
    const imgs = render(base).match(/<img [^>]*>/g) ?? [];
    for (const tag of imgs) expect(tag, tag).toMatch(/ width="\d+"/);
    for (const tag of imgs) expect(tag, tag).toMatch(/ height="\d+"/);
    const eager = imgs.filter((t) => t.includes('loading="eager"')).map((t) => t.match(/ src="[^"]*\/([a-z-]+)\.webp"/)?.[1]);
    expect(eager).toEqual(["roof", "lamp"]);
    const files = new Set(render(base).match(/\/templates\/lokta\/[a-z-]+\.webp/g));
    for (const f of files) expect(existsSync(`public${f}`), f).toBe(true);
  });

  it("uses no pale paper colours in its stylesheet and keeps every class under its own prefix", () => {
    const css = readFileSync(new URL("./lokta.css", import.meta.url), "utf8").toLowerCase();
    for (const word of ["beige", "cream", "ivory", "parchment", "pink"]) expect(css).not.toMatch(new RegExp(`\\b${word}\\b`));
    const classes = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\("[^"]*"\)/g, "").match(/(?<![\d])\.[a-z][a-z0-9-]*/g) ?? [];
    for (const c of classes) expect(c).toMatch(/^\.(lkp|tp-|is-(opening|fading|flying))/);
  });

  it("hides the photo sections with no photos and survives an absent photos object", () => {
    for (const photos of [{ cover: null, gallery: [] }, undefined]) {
      const html = render({ ...base, photos });
      expect(html).not.toContain("lkp-cover");
      expect(html).not.toContain("tp-grid");
      expect(html).toContain("Sabin");
    }
  });

  it.each([1, 10])("shows a gallery of %i", (n) => {
    const photo = { url: "/samples/g1-landscape.jpg", width: 1344, height: 756 };
    const html = render({ ...base, photos: { cover: null, gallery: Array.from({ length: n }, () => photo) } });
    expect(html.match(/class="tp-cell"/g)).toHaveLength(n);
  });

  it("leaves out every block that has no data", () => {
    const bare = render({
      ...base,
      groomParents: undefined,
      brideParents: { en: "", ne: "" },
      events: [],
      story: { en: "", ne: "" },
      info: { title: "", body: "" },
      venue: "",
      city: "",
      mapUrl: "",
      families: undefined,
      contacts: [],
      photos: undefined,
    });
    for (const gone of ["lkp-parents", "lkp-families", "lkp-events", "lkp-story", "lkp-venue", "lkp-regards", "lkp-contacts", "lkp-time", "lkp-place"]) {
      expect(bare, gone).not.toContain(gone);
    }
    expect(bare).toContain("Sabin");
    expect(bare).toContain("lkp-diyos");
  });

  it("shows English where there is no Nepali, and Nepali where there is no English", () => {
    const html = render({ ...base, groomParents: { en: "Mr. Zed", ne: "" }, couple: { ...base.couple, first: { en: "", ne: "सबिन" } } });
    expect(html).toContain("Son of Mr. Zed");
    expect(html).toMatch(/class="lkp-nm lkp-nm-ne" lang="ne"[^>]*>सबिन/);
  });

  it("shows a free-form date as plain text", () => {
    const html = render({ ...base, date: { ad: "Spring 2028", bs: "" } });
    expect(html).toContain("Spring 2028");
    expect(html).not.toContain("Wedding: ");
  });

  it("links contacts with tel: and WhatsApp, and links a map only over https", () => {
    expect(render(base)).not.toContain("tel:");
    const html = render({ ...base, mapUrl: "javascript:alert(1)", contacts: [{ name: "Hari", phone: "+977 9812345678" }] });
    expect(html).toContain('href="tel:+9779812345678"');
    expect(html).toContain('href="https://wa.me/9779812345678"');
    expect(html).not.toContain("javascript:");
  });
});
