import { Instrument_Serif, Mukta, Rozha_One } from "next/font/google";

// The marketing site's type, loaded here and in the marketing layout only (never at the root, so the dashboard,
// sign-in and wedding pages download none of it). Each face is split by script: the Latin file is preloaded, the
// Devanagari file is not, and loads by unicode-range the moment a Nepali glyph is drawn.
//   Rozha One      display, one weight (400). The sample site's Sindoor design draws with the same files.
//   Mukta          body, UI and labels: 400 / 500 / 700.
//   Instrument Serif italic: an accent for one or two short phrases.
const rozhaLatin = Rozha_One({ subsets: ["latin"], weight: "400", display: "swap", variable: "--mk-rozha-latin" });
const rozhaDeva = Rozha_One({ subsets: ["devanagari"], weight: "400", display: "swap", preload: false, variable: "--mk-rozha-deva" });
const muktaLatin = Mukta({ subsets: ["latin"], weight: ["400", "500", "700"], display: "swap", variable: "--mk-mukta-latin" });
const muktaDeva = Mukta({ subsets: ["devanagari"], weight: ["400", "500", "700"], display: "swap", preload: false, variable: "--mk-mukta-deva" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", preload: false, variable: "--mk-instrument" });

export const marketingFontVars = [rozhaLatin, rozhaDeva, muktaLatin, muktaDeva, instrument].map((f) => f.variable).join(" ");
