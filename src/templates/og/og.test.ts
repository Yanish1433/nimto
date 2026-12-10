import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, statSync } from "node:fs";
import { missingShareMetadata, shareMetadata } from "../../lib/share-metadata";
import { sampleWeddings } from "../../lib/sample-wedding";
import { TEMPLATE_IDS } from "../../lib/wedding-row";
import type { TemplateId } from "../../lib/wedding";
import { DATE_FONT, dateLines } from "./card";
import { FONT_WIDTHS } from "./font-widths";
import { ogCardFor, ogCards } from "./index";
import { NAME_LINE_HEIGHT, nameLayout, textWidth } from "./name-layout";

describe("share card lookup", () => {
  it("has a card for every template the app can render, with its files in public/", () => {
    for (const id of TEMPLATE_IDS) {
      const card = ogCardFor(id);
      expect(card, id).toBeDefined();
      expect(card?.background).toBe(`/og-cards/${id}.png`);
      for (const file of [card!.background, card!.font.file, DATE_FONT.file]) expect(existsSync(`public${file}`), file).toBe(true);
    }
    expect(Object.keys(ogCards).sort()).toEqual([...TEMPLATE_IDS].sort());
  });

  it("gives nothing for a template without a card, so the route draws the generic one", () => {
    expect(ogCardFor("janti" as TemplateId)).toBeUndefined();
    expect(ogCardFor("toString" as TemplateId)).toBeUndefined();
  });
});

describe("name size", () => {
  const box = { width: 620, height: 210 };
  const fits = (first: string, second: string) => {
    for (const widths of Object.values(FONT_WIDTHS)) {
      const { lines, size } = nameLayout(first, second, widths, box);
      for (const line of lines) expect(textWidth(line, widths, size)).toBeLessThanOrEqual(box.width);
      expect(lines.length * size * NAME_LINE_HEIGHT).toBeLessThanOrEqual(box.height);
    }
  };

  it("keeps short names large", () => {
    const { size } = nameLayout("Ram", "Sita", FONT_WIDTHS.parisienne, box);
    expect(size).toBeGreaterThanOrEqual(84);
  });

  it("splits longer names over two lines", () => {
    expect(nameLayout("Siddhartha", "Prashamsa", FONT_WIDTHS.rozhaone, box).lines).toEqual(["Siddhartha &", "Prashamsa"]);
  });

  it("fits names of 80 characters, spaced or not", () => {
    fits("Bhupendra Bahadur Shumsher Jung ".repeat(3).slice(0, 80), "Rajya Laxmi Kumari Devi Rana ".repeat(3).slice(0, 80));
    fits("W".repeat(80), "M".repeat(80));
    fits("Ram", "Sita");
  });
});

describe("date lines", () => {
  it("prints AD and BS, and leaves out what is missing", () => {
    expect(dateLines({ ad: "22 April 2027", bs: "९ बैशाख २०८४" })).toEqual({ ad: "22 April 2027", bs: "9 Baisakh 2084 BS" });
    expect(dateLines({ ad: "", bs: "" })).toEqual({ ad: "", bs: "" });
  });
});

describe("share metadata", () => {
  const wedding = sampleWeddings.find((w) => w.template === "mangal")!;
  const image = (url: string, alt = "Aryan & Riya's wedding invitation") => [expect.objectContaining({ url, width: 1200, height: 630, alt })];
  afterEach(() => vi.unstubAllEnvs());

  it("points at the template's ready-made picture on the wedding's own host, with the couple in the alt text", () => {
    vi.stubEnv("OG_DYNAMIC", "");
    const meta = shareMetadata({ ...wedding, updatedAt: "2026-12-10T10:00:00Z" });
    expect(String(meta.metadataBase)).toContain("//aryan-riya.");
    expect(meta.openGraph?.images).toEqual(image("/og-cards/static/mangal.png?v=1"));
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: image("/og-cards/static/mangal.png?v=1") });
  });

  it("uses the generic picture for a template without a card, and for no published wedding", () => {
    vi.stubEnv("OG_DYNAMIC", "");
    expect(shareMetadata({ ...wedding, template: "janti" as TemplateId }).openGraph?.images).toEqual(image("/og-cards/static/generic.png?v=1"));
    const missing = missingShareMetadata("nobody-here");
    expect(missing.openGraph?.images).toEqual(image("/og-cards/static/generic.png?v=1", "Nimto wedding invitation"));
    expect(missing.title).toBeUndefined();
  });

  it("points at the drawn card when OG_DYNAMIC is 1, versioned by the last edit", () => {
    vi.stubEnv("OG_DYNAMIC", "1");
    const edited = "2026-12-10T10:00:00Z";
    expect(shareMetadata({ ...wedding, updatedAt: edited }).openGraph?.images).toEqual(image(`/og?v=1-${Date.parse(edited)}`));
    expect(shareMetadata(wedding).openGraph?.images).toEqual(image("/og?v=1"));
  });

  it("has a committed picture, under 300 KB, for every template and the generic one", () => {
    for (const id of [...TEMPLATE_IDS, "generic"]) expect(statSync(`public/og-cards/static/${id}.png`).size, id).toBeLessThan(300_000);
  });
});
