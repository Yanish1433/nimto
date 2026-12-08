import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import type { Wedding } from "@/lib/wedding";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Yatra_One: font, Hind: font };
});

const { sampleWeddings } = await import("../../lib/sample-wedding");
const Dabu = (await import("./Dabu")).default;

const sample = sampleWeddings.find((w) => w.template === "dabu") as Wedding;
const photo = (n: number) => ({ url: `/p/${n}.jpg`, width: 800, height: 600 });
const render = (w: Wedding) => renderToStaticMarkup(<Dabu wedding={w} />);

describe("Dabu", () => {
  it("shows the cover in a window and a bento of every gallery photo when photos exist", () => {
    const html = render({ ...sample, photos: { cover: photo(0), gallery: [1, 2, 3, 4, 5, 6, 7].map(photo) } });
    expect(html).toContain("db-window-photo");
    expect(html).toContain('id="db-gallery"');
    expect(html.match(/class="db-tile/g)).toHaveLength(7);
    expect(html).toContain("db-bento-3");
    expect(html).toContain("db-bento-1"); // the lone seventh photo fills its row
  });

  it("hides the cover frame and the gallery when there are no photos", () => {
    for (const photos of [undefined, { cover: null, gallery: [] }]) {
      const html = render({ ...sample, photos });
      expect(html).not.toContain("db-window-photo");
      expect(html).not.toContain("db-cover");
      expect(html).not.toContain("db-gallery");
    }
  });

  it("shows the gallery without a cover, and a cover without a gallery", () => {
    const noCover = render({ ...sample, photos: { cover: null, gallery: [photo(1), photo(2)] } });
    expect(noCover).not.toContain("db-window-photo");
    expect(noCover).toContain("db-bento-2");
    const noGallery = render({ ...sample, photos: { cover: photo(0), gallery: [] } });
    expect(noGallery).toContain("db-window-photo");
    expect(noGallery).not.toContain("db-gallery");
  });

  it("renders with empty events and story without crashing", () => {
    const html = render({ ...sample, photos: undefined, events: [], story: { en: "", ne: "" } });
    expect(html).toContain("सुजन");
    expect(html).toContain("Made with Nimto");
  });

  it("shows both scripts and no RSVP", () => {
    const html = render(sample);
    expect(html).toContain("सुजन र अञ्जली");
    expect(html).toContain("Sujan &amp; Anjali");
    expect(html).toContain(sample.date.bs);
    expect(html).not.toMatch(/rsvp/i);
  });

  it("only links to a map over https", () => {
    expect(render({ ...sample, mapUrl: "javascript:alert(1)" })).not.toContain("Open in maps");
    expect(render(sample)).toContain("Open in maps");
  });

  it("has no cream, ivory or parchment anywhere in its folder", () => {
    const re = /#f7f1e6|#fbf6ec|#f6f0e4|#f4ede3|#f9f5ee|#faf6ec|ivory|cream|parchment/i;
    for (const f of ["Dabu.tsx", "Window.tsx", "Gallery.tsx", "CardOpen.tsx", "Petals.tsx", "dabu.css"]) {
      expect(re.test(readFileSync(new URL(`./${f}`, import.meta.url), "utf8")), f).toBe(false);
    }
  });
});
