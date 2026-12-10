import { existsSync, readFileSync, statSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Allura: font, EB_Garamond: font, Noto_Serif_Devanagari: font };
});

const Paubha = (await import("./Paubha")).default;
const base = sampleWeddings.find((w) => w.template === "paubha") as Wedding;
const render = (w: Wedding) => renderToStaticMarkup(<Paubha wedding={w} preview />);
const css = readFileSync(new URL("./paubha.css", import.meta.url), "utf8");
const ART = /\/templates\/paubha\/[a-z0-9-]+\.webp/g;

describe("Paubha", () => {
  it("renders the card in English first, then the sections", () => {
    const html = render(base);
    expect(html).toContain('data-lang="en"');
    expect(html).toContain("शुभ विवाह");
    expect(html).toContain("request the pleasure of your company");
    expect(html).toContain("Rojan");
    expect(html).toContain("Pema");
    expect(html).toContain("सुपुत्र: श्री सुरेश");
    expect(html).toContain("Daughter of Mr. Dinesh");
    expect(html).toContain("सोमबार, १४ मंसिर २०८४");
    expect(html).toContain("Monday, 29 November 2027");
    expect(html).toContain("11:00 AM onwards");
    expect(html).toContain("Patan");
    expect(html).toContain("स्वागतकर्ता: शाक्य तथा बज्राचार्य परिवार");
    expect(html).toContain("pbh-events");
    expect(html).toContain("tp-grid");
    expect(html).toContain("https://maps.google.com");
    expect(html).toContain("RSVP opens soon");
    expect(html.match(/class="pbh-event"/g)).toHaveLength(base.events.length);
  });

  it("puts the painting, then the greeting, the names, the parents and the date", () => {
    const html = render(base);
    const order = ["pbh-paint", "pbh-shubh", "pbh-names", "pbh-parents", "pbh-invite", "pbh-when", "pbh-more"].map((c) => html.indexOf(c));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order[0]).toBeGreaterThan(0);
  });

  it("gives long names a smaller size", () => {
    expect(render(base)).toContain("pbh-names-s");
    const long = "Bartholomew Raghunandan ".repeat(4).slice(0, 80);
    expect(render({ ...base, couple: { ...base.couple, first: { en: long, ne: "" } } })).toContain("pbh-names-xl");
  });

  it("gives every card image a size, loads the first screen at once and the rest lazily, and every art file exists", () => {
    const html = render(base);
    const imgs = (html.match(/<img [^>]*>/g) ?? []).filter((t) => t.includes("/templates/"));
    for (const tag of imgs) expect(tag, tag).toMatch(/ width="\d+" height="\d+"/);
    const [first, more] = html.split('class="pbh-more"');
    expect(first).not.toContain('loading="lazy"');
    expect(more.match(/<img [^>]*>/g)?.join("")).not.toContain('loading="eager"');
    const files = new Set([...(html.match(ART) ?? []), ...(css.match(ART) ?? [])]);
    for (const f of files) expect(existsSync(`public${f}`), f).toBe(true);
  });

  it("keeps the art of the first screen under 800 KB", () => {
    const first = render(base).split('class="pbh-more"')[0];
    const files = new Set([...(first.match(ART) ?? []), ...(css.match(ART) ?? [])]);
    expect(files.size).toBe(18); // all the art there is: nothing is shipped unused
    const bytes = [...files].reduce((n, f) => n + statSync(`public${f}`).size, 0);
    expect(bytes).toBeLessThan(800 * 1024);
  });

  it("keeps every class under its own prefix", () => {
    const classes = css.toLowerCase().replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\("[^"]*"\)/g, "").match(/(?<![\d])\.[a-z][a-z0-9-]*/g) ?? [];
    for (const c of classes) expect(c).toMatch(/^\.(pbh|tp-)/);
  });

  it("hides the photo sections with no photos and survives an absent photos object", () => {
    for (const photos of [{ cover: null, gallery: [] }, undefined]) {
      const html = render({ ...base, photos });
      expect(html).not.toContain("pbh-cover");
      expect(html).not.toContain("tp-grid");
      expect(html).toContain("Rojan");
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
    for (const gone of ["pbh-parents", "pbh-families", "pbh-events", "pbh-story", "pbh-venue", "pbh-regards", "pbh-contacts", "pbh-time", "pbh-place", "pbh-city"]) {
      expect(bare, gone).not.toContain(gone);
    }
    expect(bare).toContain("Rojan");
    expect(bare).toContain("pbh-rod-bottom");
  });

  it("shows English where there is no Nepali, and Nepali where there is no English", () => {
    const html = render({ ...base, groomParents: { en: "Mr. Zed", ne: "" }, couple: { ...base.couple, first: { en: "", ne: "रोजन" } } });
    expect(html).toContain("Son of Mr. Zed");
    expect(html).toMatch(/class="pbh-nm pbh-nm-ne" lang="ne"[^>]*>रोजन/);
  });

  it("shows a free-form date as plain text", () => {
    const html = render({ ...base, date: { ad: "Spring 2028", bs: "" } });
    expect(html).toContain("Spring 2028");
    expect(html).not.toContain("29 November 2027");
  });

  it("links contacts with tel: and WhatsApp, and links a map only over https", () => {
    expect(render(base)).not.toContain("tel:");
    const html = render({ ...base, mapUrl: "javascript:alert(1)", contacts: [{ name: "Hari", phone: "+977 9812345678" }] });
    expect(html).toContain('href="tel:+9779812345678"');
    expect(html).toContain('href="https://wa.me/9779812345678"');
    expect(html).not.toContain("javascript:");
  });
});
