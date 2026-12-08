import { ARCH_W, CAP_H, archPaths } from "./arch";

// All the template's artwork is hand-built SVG. Each piece is drawn once in <GulabDefs/> and placed with <use>,
// so a rose is the same rose everywhere and the DOM stays small. Only transform and opacity are ever animated.

export const COVER_H = 760; // the photo arch is 600 x 760 in the same space as the card caps
const GOLD = "#c9a14a";
const GOLD_DEEP = "#a7802f";

// One rose: six outer petals, then four rings turning lighter toward the heart. Centred on 0,0, radius ~46.
function Rose() {
  const ring = (count: number, scale: number, offset: number, fill: string, stroke: string) =>
    Array.from({ length: count }, (_, i) => (
      <use key={`${fill}-${i}`} href="#gl-petal" fill={fill} stroke={stroke} strokeWidth={1 / scale} transform={`rotate(${offset + (360 / count) * i}) scale(${scale})`} />
    ));
  return (
    <g id="gl-rose">
      <circle r="46" fill="#8a1442" />
      {ring(7, 1.12, 8, "#bf2159", "#7a1233")}
      {ring(6, 0.9, 30, "#d6336c", "#9c1a4a")}
      {ring(5, 0.66, 14, "#e0457b", "#a31d4f")}
      {ring(4, 0.44, 40, "#ea6094", "#b02a5c")}
      <path d="M-5 -2 C-5 -10 8 -9 8 0 C8 9 -9 9 -9 -3" fill="#c42a62" stroke="#8f1744" strokeWidth="1" />
      <circle r="2" fill="#f6a3c1" />
    </g>
  );
}

function Leaf() {
  return (
    <g id="gl-leaf">
      <path d="M0 0 C-22 -24 -22 -58 0 -82 C22 -58 22 -24 0 0Z" fill="#2f7152" stroke="#1d4a35" strokeWidth="1" />
      <path d="M0 0 C22 -24 22 -58 0 -82Z" fill="#245c42" />
      <path d="M0 -2 L0 -74" stroke="#9bd0ad" strokeWidth="1.2" fill="none" />
      <path d="M0 -16 L-11 -30 M0 -16 L11 -30 M0 -34 L-13 -50 M0 -34 L13 -50 M0 -52 L-9 -64 M0 -52 L9 -64" stroke="#7fbb95" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    </g>
  );
}

// A pink gypsophila sprig: thin stem, little buds with gold hearts.
function Sprig() {
  const bud = (x: number, y: number, r: number) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r={r} fill="#fbd0df" stroke="#d6336c" strokeWidth="0.7" />
      <circle cx={x} cy={y} r={r * 0.36} fill={GOLD} />
    </g>
  );
  return (
    <g id="gl-sprig">
      <path d="M0 0 C6 -22 4 -44 -6 -66 M3 -24 C14 -32 22 -34 30 -46 M1 -42 C-8 -50 -18 -52 -24 -62" fill="none" stroke="#7aa088" strokeWidth="1.1" strokeLinecap="round" />
      {bud(-6, -68, 3.6)}
      {bud(30, -48, 3.2)}
      {bud(-24, -64, 3)}
      {bud(10, -36, 2.4)}
      {bud(-9, -52, 2.2)}
      {bud(18, -56, 2.4)}
    </g>
  );
}

// The corner spray, 260 x 260: roses and leaves at the top-right, stems trailing down and to the left.
function Spray() {
  return (
    <g id="gl-spray">
      <g fill="none" stroke="#3f7a5a" strokeWidth="1.6" strokeLinecap="round">
        <path d="M262 10 C196 30 124 78 58 200" />
        <path d="M262 64 C220 108 190 168 184 258" />
        <path d="M206 4 C146 6 84 34 16 102" />
      </g>
      <use href="#gl-leaf" transform="translate(150 70) rotate(-118) scale(0.62)" />
      <use href="#gl-leaf" transform="translate(112 110) rotate(-38) scale(0.5)" />
      <use href="#gl-leaf" transform="translate(88 150) rotate(-130) scale(0.5)" />
      <use href="#gl-leaf" transform="translate(204 150) rotate(-160) scale(0.52)" />
      <use href="#gl-leaf" transform="translate(192 196) rotate(-24) scale(0.46)" />
      <use href="#gl-leaf" transform="translate(100 30) rotate(-100) scale(0.5)" />
      <use href="#gl-leaf" transform="translate(54 64) rotate(-50) scale(0.44)" />
      <use href="#gl-sprig" transform="translate(70 178) rotate(-34) scale(0.9)" />
      <use href="#gl-sprig" transform="translate(190 232) rotate(-6) scale(0.95)" />
      <use href="#gl-sprig" transform="translate(30 98) rotate(-58) scale(0.8)" />
      <use href="#gl-sprig" transform="translate(150 24) rotate(-80) scale(0.7)" />
      <use href="#gl-rose" transform="translate(208 44) scale(0.92)" />
      <use href="#gl-rose" transform="translate(236 128) rotate(24) scale(0.68)" />
      <use href="#gl-rose" transform="translate(146 52) rotate(60) scale(0.46)" />
      <use href="#gl-rose" transform="translate(172 142) rotate(12) scale(0.36)" />
    </g>
  );
}

// A satin ribbon: one band curling in from a corner, with a lighter fold along its length.
function Ribbon() {
  return (
    <g id="gl-ribbon">
      <path d="M-10 -12 C85 -24 178 44 144 136 C122 196 80 206 90 272 L64 252 L38 270 C22 204 70 182 96 126 C120 66 70 32 -10 32Z" fill="url(#gl-ribbon-fill)" stroke="#f9a8c6" strokeWidth="1" strokeOpacity="0.45" strokeLinejoin="round" />
      <path d="M-10 10 C70 4 124 56 104 124 C90 170 56 186 64 244" fill="none" stroke="#fbb6cf" strokeWidth="4" strokeOpacity="0.45" strokeLinecap="round" />
    </g>
  );
}

// The gold filigree crest: one half drawn, the other its mirror. 200 x 64, centred on x = 100.
function Crest() {
  const half = (
    <g id="gl-crest-half" fill="none" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round">
      <path d="M100 38 C112 38 120 28 134 30 C148 32 152 44 164 42 C174 40 178 32 190 34" />
      <path d="M134 30 C126 22 136 12 144 18 C150 24 142 30 137 26" />
      <path d="M100 46 C116 50 128 44 140 52 C150 58 164 56 172 50" />
      <path d="M172 50 C178 44 188 46 186 53 C184 58 177 56 178 52" />
      <path d="M100 30 C106 26 112 22 116 14 C118 9 114 6 111 9" />
      <circle cx="190" cy="34" r="1.8" fill={GOLD} stroke="none" />
      <circle cx="145" cy="19" r="1.5" fill={GOLD} stroke="none" />
    </g>
  );
  return (
    <g id="gl-crest">
      {half}
      <use href="#gl-crest-half" transform="translate(200 0) scale(-1 1)" />
      <path d="M100 4 C105 14 111 20 100 36 C89 20 95 14 100 4Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="0.6" />
      <path d="M100 52 L103 56 L100 60 L97 56Z" fill={GOLD} stroke="none" />
    </g>
  );
}

function Swash() {
  return (
    <g id="gl-swash" fill="none" stroke={GOLD} strokeWidth="1.3" strokeLinecap="round">
      <path d="M4 12 H70 C78 12 82 6 90 6 M196 12 H130 C122 12 118 6 110 6" />
      <path d="M90 6 C96 6 98 12 100 12 C102 12 104 6 110 6" />
      <path d="M100 12 L104 16 L100 20 L96 16Z" fill={GOLD} stroke="none" />
    </g>
  );
}

// Defs the page uses by id. Kept in an absolutely placed zero-size SVG (not display:none, which would
// stop clip paths and gradients from resolving).
export function GulabDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="gl-ribbon-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f06595" />
          <stop offset="0.55" stopColor="#d6336c" />
          <stop offset="1" stopColor="#b0245a" />
        </linearGradient>
        <path id="gl-petal" d="M0 0 C-22 -4 -30 -26 -12 -38 C-4 -42 4 -42 12 -38 C30 -26 22 -4 0 0Z" />
        <Rose />
        <Leaf />
        <Sprig />
        <Spray />
        <Ribbon />
        <Crest />
        <Swash />
        {/* The photo's clip, in 0..1 box units so it follows the frame at any size. */}
        <clipPath id="gl-clip-cover" clipPathUnits="objectBoundingBox">
          <path d={archPaths.innerClosed(COVER_H)} transform={`scale(${1 / ARCH_W} ${1 / COVER_H})`} />
        </clipPath>
      </defs>
    </svg>
  );
}

export const SprayArt = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 260 260" aria-hidden="true" focusable="false">
    <use href="#gl-spray" />
  </svg>
);

export const RibbonArt = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 200 280" aria-hidden="true" focusable="false">
    <use href="#gl-ribbon" />
  </svg>
);

export const CrestArt = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 200 64" aria-hidden="true" focusable="false">
    <use href="#gl-crest" />
  </svg>
);

export const SwashArt = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 200 24" aria-hidden="true" focusable="false">
    <use href="#gl-swash" />
  </svg>
);

// The hero card's top (or flipped, bottom) cap: white fill, the double gold line, the crest set inside it.
export function CardCap({ position }: { position: "top" | "bottom" }) {
  return (
    <svg className={`gl-cap gl-cap-${position}`} viewBox={`0 0 ${ARCH_W} ${CAP_H}`} aria-hidden="true" focusable="false">
      <path d={archPaths.outerCapFill} fill="#fff" />
      <path d={archPaths.outerCap} fill="none" stroke={GOLD} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <path d={archPaths.innerCap} fill="none" stroke={GOLD} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {position === "top" && <use href="#gl-crest" x="214" y="50" width="172" height="55" />}
      {position === "bottom" && <use href="#gl-crest" x="238" y="22" width="124" height="40" transform={`translate(0 ${CAP_H}) scale(1 -1)`} />}
    </svg>
  );
}

// The frame laid over the couple photo (the photo itself is clipped by #gl-clip-cover).
export function CoverFrame() {
  return (
    <>
      <svg className="gl-cover-back" viewBox={`0 0 ${ARCH_W} ${COVER_H}`} aria-hidden="true" focusable="false">
        <path d={archPaths.outerClosed(COVER_H)} fill="#fff" />
      </svg>
      <svg className="gl-cover-front" viewBox={`0 0 ${ARCH_W} ${COVER_H}`} aria-hidden="true" focusable="false">
        <path d={archPaths.outerClosed(COVER_H)} fill="none" stroke={GOLD} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        <path d={archPaths.innerClosed(COVER_H)} fill="none" stroke={GOLD} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
    </>
  );
}

export const PinArt = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 24 30" aria-hidden="true" focusable="false">
    <path d="M12 1.5C6.5 1.5 2.5 5.6 2.5 11c0 7 9.5 17 9.5 17s9.5-10 9.5-17c0-5.4-4-9.5-9.5-9.5Z" fill="#c9a14a" stroke="#a7802f" strokeWidth="1" />
    <circle cx="12" cy="11" r="3.8" fill="#fff" />
  </svg>
);
