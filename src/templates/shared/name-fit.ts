// The couple's names must show as whole words. A long word cannot wrap, so each template's CSS shrinks it:
//   font-size: min(<today's size>, max(<floor>, <width of the names box> / var(--w-en)))
// A short name keeps today's size. --w-en (Latin, width in em) and --len-ne (Nepali, letters) come from nameFit.

import type { CSSProperties } from "react";

const graphemes = new Intl.Segmenter("ne", { granularity: "grapheme" });

// The unbreakable runs of a name: split at spaces and after a hyphen (the browser may break there).
export const runs = (text: string) => text.split(/\s+|(?<=-)/);

// Longest run in graphemes, so a matra or a conjunct is one with its base. Used for Nepali. At least 1 (CSS divides by it).
export function longestRun(text: string): number {
  return Math.max(1, ...runs(text).map((run) => [...graphemes.segment(run)].length));
}

// Letter widths of one font in hundredths of an em, measured in Chrome with canvas measureText at 100px on the file
// next/font serves. A script capital is two to three times a small letter, so counting letters would not do.
export type WidthTable = { lower: number[]; upper: number[]; other: Record<string, number>; fallback: number }; // a-z, A-Z

const widthOf = (c: string, t: WidthTable) => t.lower[c.charCodeAt(0) - 97] ?? t.upper[c.charCodeAt(0) - 65] ?? t.other[c] ?? t.fallback;

// Width of the widest run in em of the font. At least 1, as above.
export function widestRun(text: string, table: WidthTable): number {
  return Math.max(100, ...runs(text).map((run) => [...run].reduce((sum, c) => sum + widthOf(c, table), 0))) / 100;
}

// The two custom properties for one name element (or one T), one per script.
export function nameFit(en: string, ne: string | undefined, table: WidthTable): CSSProperties {
  return { "--w-en": widestRun(en, table), "--len-ne": longestRun(ne ?? "") } as CSSProperties;
}

export const PARISIENNE: WidthTable = {
  lower: [44, 35, 34, 45, 36, 26, 45, 42, 18, 27, 42, 27, 66, 50, 36, 40, 45, 29, 27, 27, 43, 35, 49, 47, 43, 37],
  upper: [114, 101, 64, 98, 65, 79, 71, 108, 74, 62, 116, 83, 121, 102, 77, 88, 74, 106, 86, 76, 116, 108, 136, 125, 99, 74],
  other: { "-": 39, ".": 17, "'": 24 },
  fallback: 60,
};

export const ALEX_BRUSH: WidthTable = {
  lower: [41, 37, 28, 47, 26, 24, 37, 38, 23, 20, 39, 24, 63, 40, 28, 38, 33, 39, 36, 30, 43, 30, 45, 43, 37, 39],
  upper: [102, 82, 73, 92, 69, 63, 83, 95, 58, 82, 94, 66, 114, 93, 78, 106, 80, 75, 75, 66, 80, 69, 114, 64, 88, 74],
  other: { "-": 30, ".": 23, "'": 13 },
  fallback: 60,
};

export const PINYON: WidthTable = {
  lower: [42, 38, 33, 44, 32, 33, 45, 44, 22, 19, 42, 22, 70, 51, 37, 42, 45, 33, 29, 21, 43, 40, 56, 44, 44, 34],
  upper: [79, 80, 63, 79, 48, 61, 53, 85, 65, 60, 84, 75, 94, 72, 55, 63, 70, 86, 51, 55, 50, 50, 84, 85, 63, 78],
  other: { "-": 34, ".": 20, "'": 18 },
  fallback: 60,
};

export const GREAT_VIBES: WidthTable = {
  lower: [36, 33, 26, 37, 26, 19, 40, 34, 18, 18, 36, 21, 51, 34, 34, 34, 35, 26, 27, 20, 36, 31, 50, 33, 38, 34],
  upper: [72, 105, 71, 105, 82, 105, 70, 140, 92, 97, 120, 72, 134, 104, 73, 93, 76, 103, 93, 93, 95, 98, 135, 79, 96, 68],
  other: { "-": 40, ".": 21, "'": 11 },
  fallback: 60,
};

export const KAUSHAN: WidthTable = {
  lower: [47, 47, 42, 43, 40, 34, 45, 52, 24, 24, 52, 24, 77, 54, 44, 50, 45, 40, 35, 35, 49, 45, 64, 43, 49, 47],
  upper: [64, 72, 60, 78, 61, 55, 65, 68, 32, 51, 65, 50, 94, 68, 72, 64, 72, 69, 70, 59, 70, 62, 95, 64, 61, 70],
  other: { "-": 53, ".": 24, "'": 19 },
  fallback: 60,
};

export const ALLURA: WidthTable = {
  lower: [45, 38, 31, 37, 32, 29, 42, 46, 23, 22, 34, 23, 58, 40, 35, 37, 46, 31, 30, 23, 44, 31, 55, 41, 42, 42],
  upper: [85, 65, 53, 87, 72, 53, 80, 75, 43, 57, 56, 41, 110, 78, 71, 54, 67, 54, 59, 34, 53, 61, 98, 68, 53, 52],
  other: { "-": 38, ".": 18, "'": 15 },
  fallback: 60,
};

export const YATRA_ONE: WidthTable = {
  lower: [56, 61, 54, 59, 55, 40, 59, 60, 28, 25, 57, 24, 89, 60, 59, 58, 60, 49, 52, 42, 59, 52, 87, 50, 55, 49],
  upper: [66, 69, 71, 77, 63, 58, 81, 74, 29, 35, 68, 61, 87, 74, 80, 65, 80, 68, 73, 65, 72, 65, 111, 71, 59, 84],
  other: { "-": 47, ".": 24, "'": 16 },
  fallback: 60,
};
