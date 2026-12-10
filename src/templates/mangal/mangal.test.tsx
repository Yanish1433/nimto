import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";
import { clockBoth, clockOf, longestRun, ordinal, telHref, whatsappDigits, whatsappHref, widestRun } from "./text";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return {
    Laila: font, Yatra_One: font, Hind: font, Rozha_One: font, Martel: font, Alex_Brush: font, Great_Vibes: font, Cinzel: font,
    Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font, Parisienne: font, Kalam: font, Kaushan_Script: font, Lora: font, Allura: font, Noto_Serif_Devanagari: font, EB_Garamond: font };
});

const Mangal = (await import("./Mangal")).default;
const { templates } = await import("../index");
const base = sampleWeddings.find((w) => w.template === "mangal") as Wedding;
const render = (w: Wedding) => renderToStaticMarkup(<Mangal wedding={w} />);

describe("Mangal", () => {
  it("renders the card front, the ceremonies, the families and the contacts from the sample", () => {
    const html = render(base);
    expect(html).toContain("Lord Ganesh");
    expect(html).toContain("शुभ विवाह");
    expect(html).toContain("Aryan");
    expect(html).toContain("आर्यन");
    expect(html).toContain("Son of Mr. Suresh &amp; Mrs. Mina Karki");
    expect(html).toContain("Daughter of Mr. Gopal &amp; Mrs. Laxmi Thapa");
    expect(html).toContain("On Thursday, 18th February, 2027");
    expect(html).toContain("६ फागुन २०८३");
    expect(html).toContain("Subha Vivaha: ");
    expect(html).toContain("11:30 AM onwards");
    expect(html).toContain("Yak &amp; Yeti Hotel");
    expect(html).toContain("Karki &amp; Thapa Families");
    expect(html).toContain("mg-events");
    expect(html).toContain("tp-grid");
    expect(html).toContain("https://maps.google.com");
  });

  it("makes only the card front art eager, with the Ganesh at high priority, and everything else lazy with a size", () => {
    const imgs = render(base).match(/<img [^>]*>/g) ?? [];
    expect(imgs.length).toBeGreaterThan(10);
    for (const tag of imgs) expect(tag, tag).toMatch(/ width="\d+"/);
    for (const tag of imgs) expect(tag, tag).toMatch(/ height="\d+"/);
    const ganesh = imgs.find((t) => t.includes("ganesh.webp"));
    expect(ganesh).toContain('fetchPriority="high"');
    expect(ganesh).toContain('loading="eager"');
    expect(imgs.filter((t) => t.includes('fetchPriority="high"'))).toHaveLength(1);
    for (const name of ["spray", "plaque", "diyo.webp"]) {
      for (const tag of imgs.filter((t) => t.includes(name))) expect(tag, tag).toContain('loading="lazy"');
    }
    for (const tag of imgs.filter((t) => t.includes("/photo") || t.includes("/samples/"))) expect(tag, tag).toContain('loading="lazy"');
    // The phone gets the half-size file by srcset.
    expect(imgs.find((t) => t.includes("corner.webp"))).toContain("corner-sm.webp 450w");
  });

  it("uses no colour outside maroon, gold and marigold in its stylesheet", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./mangal.css", import.meta.url), "utf8");
    for (const word of ["beige", "cream", "ivory", "parchment", "pink"]) expect(css.toLowerCase()).not.toMatch(new RegExp(`\\b${word}\\b`));
  });

  it("hides the photo sections with no photos and survives an absent photos object", () => {
    const none = render({ ...base, photos: { cover: null, gallery: [] } });
    expect(none).not.toContain("mg-cover");
    expect(none).not.toContain("tp-grid");
    const absent = render({ ...base, photos: undefined });
    expect(absent).not.toContain("mg-cover");
    expect(absent).not.toContain("tp-grid");
    expect(absent).toContain("Aryan");
  });

  it("hides the plaque, the ceremonies, the story, the venue, the regards and the contacts when their data is empty", () => {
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
    for (const gone of ["mg-plaque", "mg-events", "mg-story", "mg-venue", "mg-regards", "mg-contacts", "mg-times", "mg-venue-line", "mg-button"]) {
      expect(bare, gone).not.toContain(gone);
    }
    // The card front and the ornaments stay.
    expect(bare).toContain("Aryan");
    expect(bare).toContain("mg-diyo");
  });

  it("shows only the parent that is given, without the joining ampersand", () => {
    const html = render({ ...base, brideParents: undefined });
    expect(html).toContain("Son of Mr. Suresh");
    expect(html).not.toContain("Daughter of");
    expect(html).not.toMatch(/Karki<\/span>[^<]*<br\/>&amp;<br\/>/);
  });

  it("shows a free-form date as plain text", () => {
    const html = render({ ...base, date: { ad: "Spring 2028", bs: "" } });
    expect(html).toContain("Spring 2028");
    expect(html).not.toContain("On Thursday");
  });

  it("links contacts with tel: and WhatsApp, and leaves a placeholder number as plain text", () => {
    expect(render(base)).not.toContain("tel:");
    const html = render({ ...base, contacts: [{ name: "Hari", phone: "+977 9812345678" }, { name: "Gita", phone: "9712345678" }, { name: "Nobody", phone: "12345" }] });
    expect(html).toContain('href="tel:+9779812345678"');
    expect(html).toContain('href="https://wa.me/9779812345678"');
    expect(html).toContain('href="https://wa.me/9779712345678"');
    expect(html).not.toContain("wa.me/12345");
  });

  it("gives every unmapped https link only when it starts with https://", () => {
    expect(render({ ...base, mapUrl: "javascript:alert(1)" })).not.toContain("mg-button");
  });
});

describe("the other templates ignore the Mangal-only fields", () => {
  const extras: Partial<Wedding> = {
    groomParents: { en: "Mr. Zed Parent", ne: "" },
    brideParents: { en: "Mrs. Yara Parent", ne: "" },
    families: { en: "Zed & Yara Families", ne: "" },
    contacts: [{ name: "Zed Contact", phone: "+977 9812345678" }],
  };
  it.each(["sindoor", "dabu", "chameli", "gulab"] as const)("%s renders without them", (id) => {
    const sample = sampleWeddings.find((w) => w.template === id) as Wedding;
    const Template = templates[id].component;
    const html = renderToStaticMarkup(<Template wedding={{ ...sample, ...extras }} />);
    for (const text of ["Zed Parent", "Yara Parent", "Zed &amp; Yara", "Zed Contact", "9812345678"]) expect(html, text).not.toContain(text);
  });
  it("the free templates stay free", () => {
    expect(templates.mangal.premium).toBe(true);
    expect([templates.sindoor, templates.dabu, templates.chameli, templates.gulab].some((t) => t.premium)).toBe(false);
  });
});

describe("text helpers", () => {
  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 18, 21, 22, 23, 30].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "18th", "21st", "22nd", "23rd", "30th"]);
  });
  it("reads a clock time out of an event time and writes it in both scripts", () => {
    expect(clockOf("Thu 18 February, 11:30 AM")).toEqual({ h: 11, m: "30", pm: false });
    expect(clockOf("Thu 18 February")).toBeNull();
    expect(clockBoth({ h: 6, m: "00", pm: true })).toEqual({ en: "6:00 PM", ne: "साँझ ६:०० बजे" });
  });
  it("normalises phone numbers for WhatsApp: digits only, country code kept, 977 added to a 10-digit Nepal mobile", () => {
    expect(whatsappDigits("+977 98 1234 5678")).toBe("9779812345678");
    expect(whatsappDigits("9812345678")).toBe("9779812345678");
    expect(whatsappDigits("9712345678")).toBe("9779712345678");
    expect(whatsappDigits("009779812345678")).toBe("9779812345678");
    expect(whatsappDigits("977 9812345678")).toBe("9779812345678");
    expect(whatsappDigits("+1 415 555 0100")).toBe("14155550100");
    expect(whatsappDigits("01 4123456")).toBeNull();
    expect(whatsappDigits("98XXXXXXXX")).toBeNull();
    expect(whatsappHref("+977 9812345678")).toBe("https://wa.me/9779812345678");
    expect(whatsappHref("4123456")).toBeNull();
  });
  it("keeps the + form in tel: links", () => {
    expect(telHref("+977 9812345678")).toBe("tel:+9779812345678");
    expect(telHref("9812345678")).toBe("tel:+9779812345678");
    expect(telHref("+977 98XXXXXXXX")).toBeNull();
    expect(telHref("01 4123456")).toBe("tel:014123456");
  });
});

describe("long names", () => {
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

  it("measures the widest Latin word in em of the script font, where capitals are far wider", () => {
    expect(widestRun("")).toBe(1);
    expect(widestRun("Rajbhandari")).toBe(4.84);
    expect(widestRun("Riya Rajbhandari")).toBe(4.84);
    expect(widestRun("RAJBHANDARI")).toBeGreaterThan(10);
    expect(widestRun("Shrestha-Pradhananga")).toBe(widestRun("Pradhananga"));
    expect(widestRun("a".repeat(80))).toBe(35.2);
  });

  it("gives each name its own sizes, one per script", () => {
    const html = render({
      ...base,
      couple: { first: { en: "Rajbhandari", ne: "राजभण्डारी" }, second: { en: "Riya", ne: "" } },
    });
    expect(html).toContain('class="mg-nm" style="--w-en:4.84;--len-ne:5"');
    expect(html).toContain('class="mg-nm" style="--w-en:2.11;--len-ne:1"');
  });
});
