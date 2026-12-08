// The scalloped baroque arch, as plain path data in a 600-wide space. Hand-drawn once and used three ways:
// the hero card's top and bottom caps, and the closed outline that frames and clips the couple photo.
// Every curve is a cubic, so the shape can be mirrored and walked backwards to make the bottom half.

export const ARCH_W = 600;
export const CAP_H = 170; // where the straight sides begin, in the same units

type Cubic = readonly [number, number, number, number, number, number];
type Shape = { sx: number; sy: number; segs: readonly Cubic[] };

// Outer line: gold, x = 6. Left half, then a crown bump in the middle, then the right half mirrored.
const OUTER: Shape = {
  sx: 6,
  sy: 100,
  segs: [
    [6, 78, 22, 74, 36, 68],
    [54, 60, 62, 44, 84, 36],
    [110, 27, 150, 26, 190, 22],
    [240, 18, 270, 16, 286, 10],
    [295.3, 6, 304.7, 6, 314, 10],
    [330, 16, 360, 18, 410, 22],
    [450, 26, 490, 27, 516, 36],
    [538, 44, 546, 60, 564, 68],
    [578, 74, 594, 78, 594, 100],
  ],
};

// Inner line: 12 units inside.
const INNER: Shape = {
  sx: 18,
  sy: 104,
  segs: [
    [18, 88, 30, 84, 42, 79],
    [62, 71, 70, 54, 92, 46],
    [116, 38, 154, 37, 194, 33],
    [242, 29, 272, 27, 288, 21],
    [296.7, 17, 303.3, 17, 312, 21],
    [328, 27, 358, 29, 406, 33],
    [446, 37, 484, 38, 508, 46],
    [530, 54, 538, 71, 558, 79],
    [570, 84, 582, 88, 582, 104],
  ],
};

const n = (v: number) => Math.round(v * 100) / 100;
const c = (s: Cubic) => `C${s.map(n).join(" ")}`;

function topCurves(s: Shape): string {
  return s.segs.map(c).join(" ");
}

// The cap: from the bottom of the left side, over the top, to the bottom of the right side. Open (for stroking).
function cap(s: Shape): string {
  return `M${s.sx} ${CAP_H} L${s.sx} ${s.sy} ${topCurves(s)} L${ARCH_W - s.sx} ${CAP_H}`;
}

// The same curves flipped top to bottom inside height h and walked from right to left.
function bottomCurves(s: Shape, h: number): string {
  const pts: [number, number][] = [[s.sx, s.sy]];
  for (const g of s.segs) pts.push([g[4], g[5]]);
  const out: string[] = [];
  for (let i = s.segs.length - 1; i >= 0; i--) {
    const g = s.segs[i];
    const to = pts[i];
    out.push(c([g[2], h - g[3], g[0], h - g[1], to[0], h - to[1]]));
  }
  return out.join(" ");
}

// A closed outline of height h (the photo frame): top cap, straight sides, flipped bottom cap.
function closed(s: Shape, h: number): string {
  const right = ARCH_W - s.sx;
  return `M${s.sx} ${h - s.sy} L${s.sx} ${s.sy} ${topCurves(s)} L${right} ${h - s.sy} ${bottomCurves(s, h)} Z`;
}

export const archPaths = {
  outerCap: cap(OUTER),
  innerCap: cap(INNER),
  outerCapFill: `${cap(OUTER)} Z`,
  outerClosed: (h: number) => closed(OUTER, h),
  innerClosed: (h: number) => closed(INNER, h),
};
