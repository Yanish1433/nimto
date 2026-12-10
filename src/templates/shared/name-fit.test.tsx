import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { Wedding } from "../../lib/wedding";
import { ALEX_BRUSH, ALLURA, GREAT_VIBES, KAUSHAN, longestRun, PARISIENNE, PINYON, widestRun, YATRA_ONE, type WidthTable } from "./name-fit";

// next/font only works inside Next's build, so give the template modules a stand-in.
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font, Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});

const { sampleWeddings } = await import("../../lib/sample-wedding");
const { templates } = await import("../index");

// Whole-word widths in px at 100px, measured in Chrome (canvas measureText, kerning included) on next/font's files.
const MEASURED: [string, WidthTable, number, number, number][] = [
  // font, table, "Rajbhandari", "RAJBHANDARI", "Pradhananga"
  ["Parisienne", PARISIENNE, 485, 1095, 525],
  ["Alex Brush", ALEX_BRUSH, 442, 958, 512],
  ["Pinyon Script", PINYON, 463, 854, 508],
  ["Great Vibes", GREAT_VIBES, 407, 1063, 447],
  ["Kaushan Script", KAUSHAN, 490, 699, 539],
  ["Allura", ALLURA, 427, 767, 480],
  ["Yatra One", YATRA_ONE, 576, 692, 634],
];

describe("width tables", () => {
  it.each(MEASURED)("%s is within 5%% of the live widths", (_font, table, title, caps, other) => {
    expect(table.lower).toHaveLength(26);
    expect(table.upper).toHaveLength(26);
    for (const [word, live] of [["Rajbhandari", title], ["RAJBHANDARI", caps], ["Pradhananga", other]] as const) {
      expect(Math.abs(widestRun(word, table) * 100 - live) / live).toBeLessThan(0.05);
    }
  });
});

describe("runs", () => {
  it("measures the longest unbreakable run of a name", () => {
    expect(longestRun("")).toBe(1);
    expect(longestRun("   ")).toBe(1);
    expect(longestRun("Rajbhandari")).toBe(11);
    expect(longestRun("Riya Pradhananga")).toBe(11);
    expect(longestRun("Shrestha-Pradhan")).toBe(9); // "Shrestha-" then "Pradhan": the browser breaks after the hyphen
    expect(longestRun("a".repeat(80))).toBe(80);
  });

  it("counts Devanagari in graphemes, so matras and conjuncts join their base", () => {
    expect(longestRun("रिया")).toBe(2);
    expect(longestRun("लक्ष्मी श्रेष्ठ")).toBe(2);
    expect(longestRun("राजभण्डारी")).toBe(5);
  });

  it("measures the widest Latin word in em of the font", () => {
    expect(widestRun("", PARISIENNE)).toBe(1);
    expect(widestRun("Rajbhandari", PARISIENNE)).toBe(4.84);
    expect(widestRun("Riya Rajbhandari", PARISIENNE)).toBe(4.84);
    expect(widestRun("Shrestha-Pradhananga", PARISIENNE)).toBe(widestRun("Pradhananga", PARISIENNE));
    expect(widestRun("a".repeat(80), PARISIENNE)).toBe(35.2);
  });
});

const first = { en: "Rajbhandari", ne: "राजभण्डारी" };
const second = { en: "Riya", ne: "रिया" };
const render = (id: keyof typeof templates) => {
  const base = sampleWeddings.find((w) => w.template === id) as Wedding;
  return renderToStaticMarkup(createElement(templates[id].component, { wedding: { ...base, couple: { first, second } } }));
};
const css = (id: string) => readFileSync(new URL(`../${id}/${id}.css`, import.meta.url), "utf8");
const vars = (en: string, ne: string, table: WidthTable) => `style="--w-en:${widestRun(en, table)};--len-ne:${longestRun(ne)}"`;

// A name per element: the card, and the opening layer's own line of names where it has one.
describe("each template hands its names' sizes to the CSS", () => {
  it.each([
    ["mangal", PARISIENNE, 'class="mg-nm"'],
    ["chameli", ALEX_BRUSH, 'class="ch-name"'],
    ["gulab", PINYON, 'class="gl-name"'],
  ] as const)("%s: one box per name", (id, table, box) => {
    const html = render(id);
    expect(html).toContain(`${box} ${vars(first.en, first.ne, table)}`);
    expect(html).toContain(`${box} ${vars(second.en, second.ne, table)}`);
    expect(css(id)).toMatch(/var\(--w-en, 1\)/);
    expect(css(id)).toMatch(/var\(--len-ne, 1\)/);
  });

  it.each([
    ["mangal", PARISIENNE],
    ["lokta", GREAT_VIBES],
    ["mithila", KAUSHAN],
    ["paubha", ALLURA],
  ] as const)("%s: the opening's names", (id, table) => {
    const html = render(id);
    expect(html).toContain(`class="tp-en" ${vars(first.en, first.ne, table)}`);
    expect(html).toContain(`class="tp-ne" lang="ne" ${vars(second.en, second.ne, table)}`);
  });

  it.each([
    ["lokta", GREAT_VIBES, "lkp-nm"],
    ["mithila", KAUSHAN, "mtp-nm"],
    ["paubha", ALLURA, "pbh-nm"],
  ] as const)("%s: the card's one-script names", (id, table, cls) => {
    expect(render(id)).toContain(`class="${cls}" lang="en" ${vars(first.en, first.en, table)}`);
    expect(css(id)).toMatch(/var\(--w-en, 1\)/);
    expect(css(id)).toMatch(/var\(--len-ne, 1\)/);
  });

  it("lokta: the opening's one line of names can break around the &", () => {
    expect(render("lokta")).toContain('<wbr/><span class="lkp-o-amp">&amp;</span><wbr/>');
  });

  it("chameli: the caption under the photo", () => {
    expect(render("chameli")).toContain(`class="tp-en" ${vars("Rajbhandari and Riya", "राजभण्डारी र रिया", ALEX_BRUSH)}`);
  });

  it("dabu: the one line of names, and the shutters' card", () => {
    const html = render("dabu");
    expect(html).toContain(`<h1 ${vars("Rajbhandari & Riya", "राजभण्डारी र रिया", YATRA_ONE)}`);
    expect(html).toContain('class="db-card-names" style="--len-ne:5"');
    expect(css("dabu")).toMatch(/\.db-hero h1 \{[^}]*container-type: inline-size/);
  });

  it("sindoor: the Nepali names, on the card and the doors", () => {
    const html = render("sindoor");
    expect(html).toContain('<h1 lang="ne" style="--len-ne:5"><span class="sd-fit">');
    expect(html).toContain('class="sd-card-names" style="--len-ne:5"');
  });
});

describe("written-in names end with no clip", () => {
  it.each([
    ["mangal", "MangalMotion"],
    ["lokta", "LoktaMotion"],
    ["mithila", "MithilaMotion"],
    ["paubha", "PaubhaMotion"],
  ])("%s", (id, file) => {
    expect(readFileSync(new URL(`../${id}/${file}.tsx`, import.meta.url), "utf8")).toContain('clipPath: "none"');
  });
});
