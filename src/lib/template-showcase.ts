import type { TemplateId } from "./wedding";
import { sampleWeddings } from "./sample-wedding";

// How the marketing pages present each design. Colours and fonts follow plan 6.2 and architecture/template-spec.md.
// Built designs carry a TemplateId from src/templates; designs still on the drawing board carry none.
export type Swatch = { name: string; hex: string };

export type Showcase = {
  key: string;
  name: string;
  /** Set when the design is built and in src/templates. */
  templateId?: TemplateId;
  premium: boolean;
  /** One line on what sets it apart. */
  signature: string;
  fonts: string[];
  swatches: Swatch[];
  /** A phone-sized picture in public/, path without extension (an .avif and a .webp exist). */
  shot: string;
  shotAlt: string;
};

export const showcases: Showcase[] = [
  {
    key: "sindoor",
    name: "Sindoor",
    templateId: "sindoor",
    premium: false,
    signature: "A marigold garland across the top and gold rules between the ceremonies.",
    fonts: ["Rozha One", "Martel"],
    swatches: [
      { name: "Sindoor", hex: "#B3122E" },
      { name: "Marigold", hex: "#F2A007" },
      { name: "Gold", hex: "#C8A24A" },
      { name: "Ivory", hex: "#FBF6EC" },
      { name: "Ink", hex: "#2A1A14" },
    ],
    shot: "/marketing/sindoor-phone",
    shotAlt: "The Sindoor design on a phone: red header with a marigold garland and the couple's names in Nepali",
  },
  {
    key: "dabu",
    name: "Dabu",
    templateId: "dabu",
    premium: false,
    signature: "Each ceremony framed in a carved Newari window, on terracotta and white.",
    fonts: ["Laila", "Hind"],
    swatches: [
      { name: "Brick", hex: "#9C3D25" },
      { name: "Carved wood", hex: "#4A2C1D" },
      { name: "Gold", hex: "#D4A43A" },
      { name: "White", hex: "#FFFFFF" },
    ],
    shot: "/marketing/dabu-phone",
    shotAlt: "The Dabu design on a phone: brick-red header and a carved window around the first ceremony",
  },
  {
    key: "chameli",
    name: "Chameli",
    templateId: "chameli",
    premium: false,
    signature: "A thin gold frame on pure white, jasmine sprays in the corners and script names.",
    fonts: ["Alex Brush", "Cinzel", "Cormorant Garamond"],
    swatches: [
      { name: "White", hex: "#FFFFFF" },
      { name: "Potey green", hex: "#0F6B3F" },
      { name: "Gold", hex: "#B8892C" },
      { name: "Marigold", hex: "#F2A20C" },
      { name: "Ink", hex: "#1C0F1F" },
    ],
    shot: "/marketing/chameli-phone",
    shotAlt: "The Chameli design on a phone: a white card in a gold frame with jasmine sprays and the names in script",
  },
  {
    key: "gulab",
    name: "Gulab Arch",
    templateId: "gulab",
    premium: false,
    signature: "A scalloped double-gold arch, rani-pink roses and satin ribbons on deep rose.",
    fonts: ["Great Vibes", "Cinzel", "Cormorant Garamond"],
    swatches: [
      { name: "Deep rose", hex: "#7A1233" },
      { name: "Sindoor", hex: "#B3122E" },
      { name: "Rani pink", hex: "#D6336C" },
      { name: "Gold", hex: "#C9A14A" },
      { name: "White", hex: "#FFFFFF" },
    ],
    shot: "/marketing/gulab-phone",
    shotAlt: "The Gulab Arch design on a phone: a white scalloped arch with gold filigree and rani-pink roses on deep rose",
  },
  {
    key: "mangal",
    name: "Mangal",
    templateId: "mangal",
    premium: true,
    signature: "A maroon and gold Ganesh card: peacocks, bells and Himalaya in a lattice frame, with the names in gold script.",
    fonts: ["Parisienne", "Cormorant Garamond", "Tiro Devanagari Hindi"],
    swatches: [
      { name: "Maroon", hex: "#7D0F1E" },
      { name: "Deep maroon", hex: "#5E0A16" },
      { name: "Gold", hex: "#E2B257" },
      { name: "Light gold", hex: "#F3D891" },
      { name: "Marigold", hex: "#F29A1C" },
    ],
    shot: "/marketing/mangal-phone",
    shotAlt: "The Mangal design on a phone: a maroon card with a gold Ganesh, peacocks and the names in gold script",
  },
  {
    key: "lokta",
    name: "Lokta",
    templateId: "lokta",
    premium: true,
    signature: "A Newari temple gateway in carved sal wood on deep green: pagoda roof, carved struts, marigold garlands and a row of diyos, with a Sukunda that lights on tap to open it.",
    fonts: ["Great Vibes", "Cormorant Garamond", "Tiro Devanagari Hindi"],
    swatches: [
      { name: "Green", hex: "#173A2B" },
      { name: "Deep green", hex: "#0F2A1F" },
      { name: "Sal wood", hex: "#4A2D1C" },
      { name: "Gold", hex: "#E5BD62" },
      { name: "Marigold", hex: "#F29A1C" },
    ],
    shot: "/marketing/lokta-phone",
    shotAlt: "The Lokta design on a phone: a carved Newari temple gateway with marigold garlands and diyos around the names in gold script on deep green",
  },
  {
    key: "mithila",
    name: "Mithila",
    templateId: "mithila",
    premium: true,
    signature: "Janakpur folk painting on handmade paper: a smiling sun, two peacocks, the wedding fish and lotus, with a card that paints itself when you tap it.",
    fonts: ["Kaushan Script", "Lora", "Kalam"],
    swatches: [
      { name: "Paper", hex: "#F7F1E3" },
      { name: "Vermilion", hex: "#C8102E" },
      { name: "Turmeric", hex: "#F2B705" },
      { name: "Indigo", hex: "#1F3A93" },
      { name: "Leaf green", hex: "#2E7D32" },
    ],
    shot: "/marketing/mithila-phone",
    shotAlt: "The Mithila design on a phone: a folk painting on paper with a smiling sun, two peacocks and fish around an arch holding the names in script",
  },
  {
    key: "paubha",
    name: "Paubha",
    templateId: "paubha",
    premium: true,
    signature: "A Newari thangka on a hanging scroll: the Buddha in a lotus mandala with clouds and auspicious symbols, unrolling when you tap it.",
    fonts: ["Allura", "EB Garamond", "Noto Serif Devanagari"],
    swatches: [
      { name: "Lapis", hex: "#1F3C88" },
      { name: "Cinnabar", hex: "#B8322A" },
      { name: "Malachite", hex: "#2F7A5A" },
      { name: "Gold", hex: "#D4A43A" },
      { name: "Ivory", hex: "#F6EEDC" },
    ],
    shot: "/marketing/paubha-phone",
    shotAlt: "The Paubha design on a phone: a hanging thangka scroll with the Buddha in a flaming lotus mandala on deep blue, above the names in gold script",
  },
  {
    key: "janti",
    name: "Janti",
    premium: false,
    signature: "Prayer-flag bunting and an illustrated janti procession with the doli.",
    fonts: ["Kalam", "Mukta"],
    swatches: [
      { name: "Cream", hex: "#FFF8EC" },
      { name: "Flag blue", hex: "#2E6FD8" },
      { name: "Flag red", hex: "#D93A3A" },
      { name: "Flag green", hex: "#2E9E5B" },
      { name: "Flag yellow", hex: "#F2C230" },
    ],
    shot: "/marketing/design-janti",
    shotAlt: "The Janti design: prayer-flag bunting, the janti band and doli, and ceremony cards with stamps",
  },
];

// The sample wedding that shows a built design live, if there is one.
export function sampleSlugFor(templateId: TemplateId | undefined): string | undefined {
  if (!templateId) return undefined;
  return sampleWeddings.find((w) => w.template === templateId)?.slug;
}
