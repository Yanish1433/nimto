// Hand-built jasmine (chameli) art as inline SVG. Each piece is drawn once in <ChameliDefs /> and placed with
// <use>, so the corners match and the DOM stays small. Only transform/opacity are ever animated; no SVG filters.
// Colours: white petals #ffffff, potey green #0f6b3f, marigold centre #f2a20c, gold #b8892c.
const GREEN = "#0f6b3f";
const GREEN_LIGHT = "#1b8a55";
const GREEN_DEEP = "#0a4a2b";
const GOLD = "#b8892c";
const MARIGOLD = "#f2a20c";

type Pt = [number, number];

function bezier(p: [Pt, Pt, Pt, Pt], t: number): { x: number; y: number; rot: number } {
  const [a, b, c, d] = p;
  const u = 1 - t;
  const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0];
  const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
  const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]);
  const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]);
  // 0 deg points up, like the leaf symbol
  return { x, y, rot: (Math.atan2(dx, -dy) * 180) / Math.PI };
}

const branch = (p: [Pt, Pt, Pt, Pt]) => `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`.replace(/,/g, " ");

// A stem with paired leaves that shrink toward the tip, plus a terminal leaf.
function Stem({ p, from = 0.12, to = 0.95, count = 6, size = 0.5, shrink = 0.3 }: { p: [Pt, Pt, Pt, Pt]; from?: number; to?: number; count?: number; size?: number; shrink?: number }) {
  const leaves = [];
  for (let i = 0; i < count; i++) {
    const t = from + ((to - from) * i) / Math.max(1, count - 1);
    const { x, y, rot } = bezier(p, t);
    const s = size * (1 - shrink * (i / count));
    const spread = 52 - i * 2;
    leaves.push(
      <use key={`l${i}`} href="#ch-leaf" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rot - spread).toFixed(1)}) scale(${s.toFixed(2)})`} />,
      <use key={`r${i}`} href="#ch-leaf" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rot + spread).toFixed(1)}) scale(${(s * 0.92).toFixed(2)})`} />,
    );
  }
  const tip = bezier(p, 1);
  return (
    <g>
      <path d={branch(p)} fill="none" stroke={GREEN_DEEP} strokeWidth="2.6" strokeLinecap="round" />
      {leaves}
      <use href="#ch-leaf" transform={`translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)}) rotate(${tip.rot.toFixed(1)}) scale(${(size * 0.6).toFixed(2)})`} />
    </g>
  );
}

// A thin twig carrying a few buds.
function Twig({ p, buds }: { p: [Pt, Pt, Pt, Pt]; buds: number[] }) {
  return (
    <g>
      <path d={branch(p)} fill="none" stroke={GREEN} strokeWidth="1.4" strokeLinecap="round" />
      {buds.map((t, i) => {
        const { x, y, rot } = bezier(p, t);
        return <use key={i} href="#ch-bud" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rot + (i % 2 ? 28 : -28)).toFixed(1)})`} />;
      })}
      {(() => {
        const e = bezier(p, 1);
        return <use href="#ch-bud" transform={`translate(${e.x.toFixed(1)} ${e.y.toFixed(1)}) rotate(${e.rot.toFixed(1)}) scale(.8)`} />;
      })()}
    </g>
  );
}

const A: [Pt, Pt, Pt, Pt] = [[-14, 62], [70, 36], [150, 52], [286, 8]]; // along the top edge
const B: [Pt, Pt, Pt, Pt] = [[34, -12], [58, 80], [34, 170], [62, 306]]; // down the left edge

export function ChameliDefs() {
  const petals = (r: number, fill: string, stroke: string, scale: number, veins: boolean) =>
    Array.from({ length: 5 }, (_, i) => (
      <g key={i} transform={`rotate(${r + i * 72}) scale(${scale})`}>
        <path d="M0 -3C-13 -14 -15 -34 0 -48C15 -34 13 -14 0 -3Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        {veins && <path d="M0 -8V-40M0 -14L-5 -26M0 -14L5 -26M0 -24L-3 -34M0 -24L3 -34" fill="none" stroke="#cfe3d7" strokeWidth="0.55" strokeLinecap="round" />}
      </g>
    ));

  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ch-petal" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f0f7f2" />
          <stop offset="0.45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id="ch-heart">
          <stop offset="0" stopColor="#f7b733" />
          <stop offset="1" stopColor="#d98a00" />
        </radialGradient>

        {/* leaf: base at the origin, tip 98 up; two greens for a lit half and a shaded half, veins both sides */}
        <g id="ch-leaf">
          <path d="M0 0C-17 -22 -19 -66 0 -98Z" fill={GREEN} />
          <path d="M0 0C17 -22 19 -66 0 -98Z" fill={GREEN_LIGHT} />
          <path d="M0 0V-96" stroke={GREEN_DEEP} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M0 -14L-10 -26M0 -28L-12 -42M0 -42L-11 -57M0 -56L-8 -70M0 -70L-5 -82M0 -14L10 -26M0 -28L12 -42M0 -42L11 -57M0 -56L8 -70M0 -70L5 -82" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="0.9" strokeLinecap="round" fill="none" />
        </g>

        {/* bud: base at the origin, pointing up */}
        <g id="ch-bud">
          <path d="M0 0C-7 -5 -8 -14 0 -26C8 -14 7 -5 0 0Z" fill="#ffffff" stroke="#bcd6c6" strokeWidth="0.7" />
          <path d="M0 -4V-20" stroke="#cfe3d7" strokeWidth="0.6" />
          <path d="M-5 2C-4 -6 -2 -8 0 -9C2 -8 4 -6 5 2C2 4 -2 4 -5 2Z" fill={GREEN} />
        </g>

        {/* blossom: five pointed petals over five shaded ones, marigold heart with stamens; centred, 100 wide */}
        <g id="ch-blossom">
          {petals(36, "#f1f7f3", "#c4dccd", 0.92, false)}
          {petals(0, "url(#ch-petal)", "#c4dccd", 1, true)}
          <circle r="9.5" fill="#f4f9f6" stroke="#cfe3d7" strokeWidth="0.6" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30})`}>
              <path d="M0 -6V-14" stroke="#d98a00" strokeWidth="0.8" strokeLinecap="round" />
              <circle cy="-15" r="1.7" fill={MARIGOLD} />
            </g>
          ))}
          <circle r="6" fill="url(#ch-heart)" />
          <circle r="2.4" fill="#fbd77a" opacity="0.8" />
        </g>

        {/* a blossom with two leaves and a bud, for small places */}
        <g id="ch-cluster">
          <use href="#ch-leaf" transform="rotate(-62) scale(.5)" />
          <use href="#ch-leaf" transform="rotate(52) scale(.46)" />
          <use href="#ch-leaf" transform="rotate(168) scale(.42)" />
          <use href="#ch-blossom" transform="scale(.46)" />
        </g>

        {/* the corner spray, drawn for the top-left corner of a 320 x 320 box */}
        <g id="ch-spray">
          <Stem p={A} count={7} size={0.5} />
          <Stem p={B} count={8} size={0.52} from={0.18} />
          <Twig p={[[90, 52], [120, 24], [150, 22], [176, 6]]} buds={[0.4, 0.7]} />
          <Twig p={[[44, 120], [24, 150], [30, 178], [12, 204]]} buds={[0.45, 0.75]} />
          <Twig p={[[120, 50], [150, 70], [184, 66], [212, 80]]} buds={[0.5, 0.8]} />
          <Twig p={[[40, 210], [66, 226], [64, 250], [86, 266]]} buds={[0.4, 0.75]} />
          <use href="#ch-blossom" transform="translate(150 46) rotate(14) scale(.5)" />
          <use href="#ch-blossom" transform="translate(40 158) rotate(-20) scale(.5)" />
          <use href="#ch-blossom" transform="translate(76 252) rotate(30) scale(.34)" />
          <use href="#ch-blossom" transform="translate(222 22) rotate(8) scale(.34)" />
          <use href="#ch-blossom" transform="translate(78 78) rotate(-8) scale(1.3)" />
        </g>

        {/* small gold sprig for the frame's other two corners; stem from bottom-left to top-right of a 60 box */}
        <g id="ch-sprig">
          <path d="M6 54C16 40 28 26 50 8" fill="none" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
          {[
            [16, 44, -50],
            [16, 44, 40],
            [26, 33, -40],
            [26, 33, 50],
            [37, 21, -30],
            [37, 21, 60],
          ].map(([x, y, r], i) => (
            <path key={i} d="M0 0C-3.5 -5 -3.5 -12 0 -17C3.5 -12 3.5 -5 0 0Z" fill={GOLD} transform={`translate(${x} ${y}) rotate(${r})`} />
          ))}
          <path d="M50 8L56 2" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M0 0C-3.5 -5 -3.5 -12 0 -17C3.5 -12 3.5 -5 0 0Z" fill={GOLD} transform="translate(50 8) rotate(40)" />
        </g>

        <path id="ch-heart-mark" d="M0 3C-6 -2 -5 -7 -2.5 -7C-1 -7 0 -6 0 -5C0 -6 1 -7 2.5 -7C5 -7 6 -2 0 3Z" fill={GOLD} />
      </defs>
    </svg>
  );
}

export function Spray({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="-20 -20 340 340" aria-hidden="true" focusable="false">
      <use href="#ch-spray" />
    </svg>
  );
}

export function Sprig({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <use href="#ch-sprig" />
    </svg>
  );
}

// Thin gold rule with a heart in the middle.
export function HeartRule({ className = "" }: { className?: string }) {
  return (
    <svg className={`ch-heartrule ${className}`} viewBox="0 0 240 14" aria-hidden="true" focusable="false">
      <path d="M0 7H104M136 7H240" stroke={GOLD} strokeWidth="1" />
      <use href="#ch-heart-mark" transform="translate(120 7) scale(1.3)" />
    </svg>
  );
}

// A blossom and leaves, for the corners of the arch frame.
export function Cluster({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="-34 -34 76 76" aria-hidden="true" focusable="false">
      <use href="#ch-cluster" />
    </svg>
  );
}

// A quiet street-map tile with a gold pin, for the venue.
export function MapTile() {
  return (
    <svg className="ch-map" viewBox="0 0 400 220" role="img" aria-label="Map of the venue area">
      <rect width="400" height="220" fill="#eef6f1" />
      <path d="M-10 150C80 130 140 170 230 120S360 90 410 110" stroke="#ffffff" strokeWidth="14" fill="none" />
      <path d="M60 -10C80 60 130 90 120 230" stroke="#ffffff" strokeWidth="10" fill="none" />
      <path d="M290 -10C270 50 300 110 340 230" stroke="#ffffff" strokeWidth="8" fill="none" />
      <path d="M-10 60C60 70 150 40 250 56S360 40 410 30" stroke="#d7e8de" strokeWidth="5" fill="none" />
      <path d="M150 230C170 190 210 170 260 175" stroke="#cfe3d7" strokeWidth="5" fill="none" />
      <ellipse cx="320" cy="170" rx="52" ry="30" fill="#cfe3d7" />
      <ellipse cx="86" cy="52" rx="40" ry="22" fill="#cfe3d7" />
      <g transform="translate(200 104)">
        <ellipse cy="40" rx="14" ry="4.5" fill="#0a4a2b" opacity="0.2" />
        <path d="M0 40C-20 14 -24 4 -24 -8A24 24 0 0 1 24 -8C24 4 20 14 0 40Z" fill={GREEN} stroke={GOLD} strokeWidth="2" />
        <circle cy="-8" r="9" fill="#fff" />
        <circle cy="-8" r="4" fill={MARIGOLD} />
      </g>
    </svg>
  );
}
