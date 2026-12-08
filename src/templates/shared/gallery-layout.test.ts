import { describe, expect, it } from "vitest";
import { areaName, galleryLayout, MAX_GALLERY } from "./gallery-layout";

const grid = (rows: string[]) => rows.map((r) => r.split(" "));

// Every count 1-10: rectangular, no hole, each photo exactly once in one rectangle, nothing past the last photo,
// and the last row is not a lone small tile (it is a full row of the grid).
describe.each(Array.from({ length: MAX_GALLERY }, (_, i) => i + 1))("gallery layout for %i photos", (n) => {
  const layout = galleryLayout(n)!;
  it.each([
    ["mobile", 2],
    ["desktop", 12],
  ] as const)("%s fills a %i-column rectangle with each photo once", (which, cols) => {
    const g = grid(layout[which]);
    expect(g.every((r) => r.length === cols)).toBe(true);
    const names = new Set(g.flat());
    expect([...names].sort()).toEqual(Array.from({ length: n }, (_, i) => areaName(i)).sort()); // no hole, none missing
    for (const name of names) {
      // one rectangle: the cells of a name form a box
      const cells = g.flatMap((r, y) => r.map((c, x) => [c, x, y] as const).filter(([c]) => c === name));
      const xs = cells.map((c) => c[1]);
      const ys = cells.map((c) => c[2]);
      const w = Math.max(...xs) - Math.min(...xs) + 1;
      const h = Math.max(...ys) - Math.min(...ys) + 1;
      expect(cells.length).toBe(w * h);
    }
  });
  it("mobile ends on a full row: a wide tile or a pair, never one tile beside a gap", () => {
    const last = grid(layout.mobile).at(-1)!;
    expect(new Set(last).size === 1 || new Set(last).size === 2).toBe(true);
  });
  it("desktop's last row has no lone narrow tile", () => {
    const last = grid(layout.desktop).at(-1)!;
    expect(last.length).toBe(12);
    if (n > 1) expect(new Set(last).size).toBeGreaterThanOrEqual(2);
  });
});

it("has no layout for zero photos, and clamps above 10", () => {
  expect(galleryLayout(0)).toBeNull();
  expect(galleryLayout(14)).toEqual(galleryLayout(10));
});
