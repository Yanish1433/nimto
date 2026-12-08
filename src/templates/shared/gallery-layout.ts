// Gallery layouts for 1 to 10 photos (a paid wedding holds at most 10; src/lib/photos.ts). Each count has its own
// CSS grid-template-areas, so the grid is always a full rectangle: no empty cell, no lone tile at the end.
// Letters a..j are the photos in order. Mobile is 2 columns, desktop (1024px+) is 12 columns; every row is one
// fixed height (--tp-g-row-m / --tp-g-row), and a tile spanning two rows is simply taller.
export const MAX_GALLERY = 10;

const LETTERS = "abcdefghij";
export const areaName = (i: number) => LETTERS[i];

// Mobile: a wide tile, then pairs, finishing on a full row (a pair or a wide tile).
const MOBILE: Record<number, string[]> = {
  1: ["a a", "a a"],
  2: ["a b", "a b"],
  3: ["a a", "b c"],
  4: ["a a", "b c", "d d"],
  5: ["a a", "b c", "d e"],
  6: ["a a", "b c", "d e", "f f"],
  7: ["a a", "b c", "d e", "f g"],
  8: ["a a", "b c", "d e", "f g", "h h"],
  9: ["a a", "b c", "d e", "f g", "h i"],
  10: ["a a", "b c", "d e", "f f", "g h", "i j"],
};

const row = (...cells: [string, number][]) => cells.flatMap(([name, span]) => Array<string>(span).fill(name)).join(" ");

// Desktop, 12 columns.
const DESKTOP: Record<number, string[]> = {
  1: [row(["a", 12]), row(["a", 12])],
  2: [row(["a", 6], ["b", 6]), row(["a", 6], ["b", 6])],
  3: [row(["a", 6], ["b", 6]), row(["a", 6], ["c", 6])],
  4: [row(["a", 8], ["b", 4]), row(["c", 4], ["d", 8])],
  5: [row(["a", 6], ["b", 3], ["c", 3]), row(["a", 6], ["d", 3], ["e", 3])],
  6: [row(["a", 4], ["b", 4], ["c", 4]), row(["d", 4], ["e", 4], ["f", 4])],
  7: [row(["a", 6], ["b", 6]), row(["a", 6], ["c", 3], ["d", 3]), row(["e", 4], ["f", 4], ["g", 4])],
  8: [row(["a", 6], ["b", 3], ["c", 3]), row(["a", 6], ["d", 3], ["e", 3]), row(["f", 4], ["g", 4], ["h", 4])],
  9: [row(["a", 4], ["b", 4], ["c", 4]), row(["d", 4], ["e", 4], ["f", 4]), row(["g", 4], ["h", 4], ["i", 4])],
  10: [
    row(["a", 6], ["b", 3], ["c", 3]),
    row(["a", 6], ["d", 3], ["e", 3]),
    row(["f", 3], ["g", 3], ["j", 6]),
    row(["h", 3], ["i", 3], ["j", 6]),
  ],
};

const css = (rows: string[]) => rows.map((r) => `"${r}"`).join(" ");

export type GalleryLayout = { mobile: string[]; desktop: string[] };
export function galleryLayout(n: number): GalleryLayout | null {
  const count = Math.min(Math.floor(n), MAX_GALLERY);
  if (!(count >= 1)) return null;
  return { mobile: MOBILE[count], desktop: DESKTOP[count] };
}
// Inline custom properties for the grid element.
export function galleryVars(n: number): Record<string, string> {
  const layout = galleryLayout(n);
  return layout ? { "--tp-areas-m": css(layout.mobile), "--tp-areas-d": css(layout.desktop) } : {};
}
