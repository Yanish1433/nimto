import { existsSync, readFileSync, statSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Kalam: font, Kaushan_Script: font, Lora: font };
});

const Mithila = (await import("./Mithila")).default;
const base = sampleWeddings.find((w) => w.template === "mithila") as Wedding;
const render = (w: Wedding) => renderToStaticMarkup(<Mithila wedding={w} preview />);

describe("Mithila", () => {
  it("renders the card in English first, with the names in the arch, then the sections", () => {
    const html = render(base);
    expect(html).toContain('data-lang="en"');
    expect(html).toContain("शुभ विवाह");
    expect(html).toContain("सपरिवार निमन्त्रणा");
    expect(html).toContain("Nabin");
    expect(html).toContain("Asmita");
    expect(html).toContain("सुपुत्र: श्री रमेश");
    expect(html).toContain("Daughter of Mr. Prakash");
    expect(html).toContain("बिहीबार, १३ फागुन २०८३");
    expect(html).toContain("Thursday, 25 February 2027");
    expect(html).toContain("Time: 7:00 PM onwards");
    expect(html).toContain("स्वागतकर्ता: झा तथा कर्ण परिवार");
    expect(html).toContain("mtp-events");
    expect(html).toContain("tp-grid");
    expect(html).toContain("https://maps.google.com");
    expect(html).toContain("RSVP opens soon");
    expect(html.match(/class="mtp-motif"/g)).toHaveLength(base.events.length);
  });

  it("keeps only the greeting, the invitation and the names inside the arch", () => {
    const html = render(base);
    const arch = html.slice(html.indexOf('class="mtp-inside"'), html.indexOf("</h1>"));
    expect(arch).toContain("शुभ विवाह");
    expect(arch).not.toContain("Son of");
    expect(html.indexOf("Son of")).toBeLessThan(html.indexOf("Thursday, 25 February"));
  });

  it("gives long names a smaller size", () => {
    expect(render(base)).toContain("mtp-names-s");
    const long = "Bartholomew Raghunandan ".repeat(4).slice(0, 80);
    expect(render({ ...base, couple: { ...base.couple, first: { en: long, ne: "" } } })).toContain("mtp-names-xl");
  });

  it("loads only the sun and the arch at once, every card image with a size, and every art file exists", () => {
    const html = renderToStaticMarkup(<Mithila wedding={base} />);
    const imgs = (render(base).match(/<img [^>]*>/g) ?? []).filter((t) => t.includes("/templates/"));
    for (const tag of imgs) expect(tag, tag).toMatch(/ width="\d+" height="\d+"/);
    const eager = imgs.filter((t) => t.includes('loading="eager"')).map((t) => t.match(/ src="[^"]*\/([a-z0-9-]+)\.webp"/)?.[1]);
    expect(eager).toEqual(["sun-rays", "sun-face", "arch-frame"]);
    const css = readFileSync(new URL("./mithila.css", import.meta.url), "utf8");
    const files = new Set([...(html.match(/\/templates\/mithila\/[a-z0-9-]+\.webp/g) ?? []), ...(css.match(/\/templates\/mithila\/[a-z0-9-]+\.webp/g) ?? [])]);
    for (const f of files) expect(existsSync(`public${f}`), f).toBe(true);
  });

  it("keeps the art of the first screen under 700 KB", () => {
    const html = renderToStaticMarkup(<Mithila wedding={base} />);
    const first = html.slice(0, html.indexOf('class="mtp-more"'));
    const files = new Set([...(first.match(/\/templates\/mithila\/[a-z0-9-]+\.webp/g) ?? []), "/templates/mithila/border-tile.webp", "/templates/mithila/border-tile-l.webp", "/templates/mithila/border-tile-r.webp"]);
    const bytes = [...files].reduce((n, f) => n + statSync(`public${f}`).size, 0);
    expect(bytes).toBeLessThan(700 * 1024);
  });

  it("keeps every class under its own prefix", () => {
    const css = readFileSync(new URL("./mithila.css", import.meta.url), "utf8").toLowerCase();
    const classes = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\("[^"]*"\)/g, "").match(/(?<![\d])\.[a-z][a-z0-9-]*/g) ?? [];
    for (const c of classes) expect(c).toMatch(/^\.(mtp|tp-)/);
  });

  it("hides the photo sections with no photos and survives an absent photos object", () => {
    for (const photos of [{ cover: null, gallery: [] }, undefined]) {
      const html = render({ ...base, photos });
      expect(html).not.toContain("mtp-cover");
      expect(html).not.toContain("tp-grid");
      expect(html).toContain("Nabin");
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
    for (const gone of ["mtp-parents", "mtp-families", "mtp-events", "mtp-story", "mtp-venue", "mtp-regards", "mtp-contacts", "mtp-time", "mtp-place"]) {
      expect(bare, gone).not.toContain(gone);
    }
    expect(bare).toContain("Nabin");
    expect(bare).toContain("mtp-procession");
  });

  it("shows English where there is no Nepali, and Nepali where there is no English", () => {
    const html = render({ ...base, groomParents: { en: "Mr. Zed", ne: "" }, couple: { ...base.couple, first: { en: "", ne: "नबिन" } } });
    expect(html).toContain("Son of Mr. Zed");
    expect(html).toMatch(/class="mtp-nm mtp-nm-ne" lang="ne"[^>]*>नबिन/);
  });

  it("shows a free-form date as plain text", () => {
    const html = render({ ...base, date: { ad: "Spring 2028", bs: "" } });
    expect(html).toContain("Spring 2028");
    expect(html).not.toContain("25 February 2027");
  });

  it("links contacts with tel: and WhatsApp, and links a map only over https", () => {
    expect(render(base)).not.toContain("tel:");
    const html = render({ ...base, mapUrl: "javascript:alert(1)", contacts: [{ name: "Hari", phone: "+977 9812345678" }] });
    expect(html).toContain('href="tel:+9779812345678"');
    expect(html).toContain('href="https://wa.me/9779812345678"');
    expect(html).not.toContain("javascript:");
  });
});
