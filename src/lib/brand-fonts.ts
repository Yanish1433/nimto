import { Anek_Devanagari, Eczar } from "next/font/google";

// The landing page's fonts, for the sign-in and dashboard pages. Same settings as src/app/page.tsx,
// so Next serves the same font files. Wedding pages never import this.
const eczar = Eczar({
  subsets: ["latin", "devanagari"],
  weight: ["600"],
  variable: "--font-eczar",
});
const anek = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  weight: ["400", "600"],
  variable: "--font-anek",
});

export const brandFontClasses = `${eczar.variable} ${anek.variable} font-body`;
