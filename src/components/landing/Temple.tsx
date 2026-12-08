// A Nepali pagoda temple, drawn by hand in SVG: a stepped plinth, four tiers of walls and sweeping roofs with
// upturned eaves, a gajur finial, bells at every eave tip, marigold garlands and two strings of prayer flags.
// It is plain markup (no script), so it shows whole with no JavaScript and under reduced motion.
// TempleMotion finds the parts by their tm- classes and builds it on scroll.

const CX = 300;
const RED = "#b3122e";
const GOLD = "#f2a20c";
const GOLD_LIGHT = "#ffd36b";
const PLUM = "#1c0f1f";
const WALL = "#2b1830";

type Tier = { i: number; hw: number; wh: number; rHalf: number; wallTop: number; yb: number; ye: number; yt: number };

function tiers(): Tier[] {
  const out: Tier[] = [];
  let yb = 444;
  for (let i = 0; i < 4; i++) {
    const hw = 130 - 28 * i;
    const wh = 58 - 6 * i;
    const rh = 44 - 3 * i;
    const rHalf = hw + 74 - 10 * i;
    const wallTop = yb - wh;
    const ye = wallTop + 12;
    const yt = ye - rh;
    out.push({ i, hw, wh, rHalf, wallTop, yb, ye, yt });
    yb = yt + 7;
  }
  return out;
}

const WINDOWS: number[][] = [[-100, -64, 64, 100], [-74, -42, 42, 74], [-48, -16, 16, 48], [-20, 20]];
const FLAG_COLOURS = ["#d6336c", GOLD, "#ffffff", "#0f6b3f", RED];

function roofPath(t: Tier) {
  const L = CX - t.rHalf;
  const R = CX + t.rHalf;
  const tl = CX - t.hw - 14;
  const tr = CX + t.hw + 14;
  const { ye, yt } = t;
  return `M${L} ${ye - 18} Q${L + 26} ${ye + 6} ${L + 62} ${ye} L${R - 62} ${ye} Q${R - 26} ${ye + 6} ${R} ${ye - 18} Q${R - 40} ${ye - 14} ${tr} ${yt} L${tl} ${yt} Q${L + 40} ${ye - 14} ${L} ${ye - 18} Z`;
}
function eavePath(t: Tier) {
  const L = CX - t.rHalf;
  const R = CX + t.rHalf;
  const { ye } = t;
  return `M${L} ${ye - 18} Q${L + 26} ${ye + 6} ${L + 62} ${ye} L${R - 62} ${ye} Q${R - 26} ${ye + 6} ${R} ${ye - 18}`;
}
function bell(x: number, y: number, key: string) {
  return (
    <g key={key} className="tm-bell">
      <g className="tm-sway">
        <path d={`M${x} ${y}V${y + 8}`} stroke={GOLD} strokeWidth="1.6" />
        <path d={`M${x - 5} ${y + 8}Q${x - 5} ${y + 19} ${x - 8} ${y + 22}H${x + 8}Q${x + 5} ${y + 19} ${x + 5} ${y + 8}Z`} fill={GOLD} />
        <circle cx={x} cy={y + 24.5} r="2.2" fill={GOLD_LIGHT} />
      </g>
    </g>
  );
}
function flags(side: -1 | 1) {
  // Points along a curved string from the finial down to the side, a small flag hanging at each.
  const P0 = { x: CX, y: 68 };
  const P1 = { x: CX + side * 150, y: 150 };
  const P2 = { x: CX + side * 276, y: 268 };
  const pts = Array.from({ length: 10 }, (_, k) => {
    const u = (k + 1) / 11;
    const a = (1 - u) * (1 - u);
    const b = 2 * (1 - u) * u;
    const c = u * u;
    return { x: a * P0.x + b * P1.x + c * P2.x, y: a * P0.y + b * P1.y + c * P2.y };
  });
  return (
    <g className={`tm-flags tm-flags--${side < 0 ? "l" : "r"}`}>
      <path d={`M${P0.x} ${P0.y}Q${P1.x} ${P1.y} ${P2.x} ${P2.y}`} fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1.4" />
      {pts.map((p, k) => (
        <g key={k} className="tm-flag" style={{ ["--k" as string]: k }}>
          <path d={`M${p.x} ${p.y}l${side * 13} 3v17l${-side * 13} -3z`} fill={FLAG_COLOURS[k % FLAG_COLOURS.length]} />
        </g>
      ))}
    </g>
  );
}

export default function Temple({ label }: { label: string }) {
  const ts = tiers();
  const top = ts[3];
  const fy = top.yt; // the finial stands on the last roof
  return (
    <svg className="tm" data-temple viewBox="0 0 600 540" role="img" aria-label={label} preserveAspectRatio="xMidYMax meet">
      {/* Ground */}
      <path d="M0 520H600" stroke="rgb(255 255 255 / 0.18)" strokeWidth="2" />
      <g className="tm-flags-wrap">
        {flags(-1)}
        {flags(1)}
      </g>
      {/* Stepped plinth */}
      <g className="tm-base">
        <rect x="76" y="494" width="448" height="26" fill={WALL} stroke={GOLD} strokeWidth="2" />
        <rect x="104" y="468" width="392" height="26" fill={WALL} stroke={GOLD} strokeWidth="2" />
        <rect x="136" y="444" width="328" height="24" fill={WALL} stroke={GOLD} strokeWidth="2" />
        <path d="M262 520V494M338 520V494M274 494V468M326 494V468" stroke={GOLD} strokeWidth="2" opacity=".6" />
        <path d="M244 520V506h112v14M258 494V482h84v12" fill="none" stroke={GOLD} strokeWidth="2" opacity=".5" />
      </g>
      {ts.map((t) => {
        const L = CX - t.rHalf;
        const R = CX + t.rHalf;
        return (
          <g key={t.i} className="tm-tier" data-tier={t.i}>
            {/* Wall */}
            <rect x={CX - t.hw} y={t.wallTop} width={t.hw * 2} height={t.wh} fill={WALL} stroke={GOLD} strokeWidth="2" />
            {WINDOWS[t.i].map((dx) => (
              <g key={dx}>
                <rect className="tm-window" x={CX + dx - 7} y={t.wallTop + 29} width="14" height={t.wh - 38} rx="7" fill={GOLD} />
                <path d={`M${CX + dx} ${t.wallTop + 29}V${t.wallTop + t.wh - 9}`} stroke={PLUM} strokeWidth="1" opacity=".5" />
              </g>
            ))}
            {t.i === 0 && (
              <g>
                <path d={`M${CX - 17} ${t.yb}V${t.yb - 34}Q${CX} ${t.yb - 50} ${CX + 17} ${t.yb - 34}V${t.yb}Z`} fill={PLUM} stroke={GOLD} strokeWidth="2" />
                <path d={`M${CX} ${t.yb - 44}V${t.yb}`} stroke={GOLD} strokeWidth="1.5" opacity=".6" />
              </g>
            )}
            {/* Carved struts under the eaves */}
            <path
              d={`M${CX - t.hw} ${t.ye + 34}L${CX - t.hw - 36} ${t.ye + 2}M${CX + t.hw} ${t.ye + 34}L${CX + t.hw + 36} ${t.ye + 2}M${CX - t.hw + 14} ${t.ye + 34}L${CX - t.hw - 14} ${t.ye + 4}M${CX + t.hw - 14} ${t.ye + 34}L${CX + t.hw + 14} ${t.ye + 4}`}
              stroke={GOLD}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity=".75"
            />
            {/* Roof */}
            <path d={roofPath(t)} fill={RED} />
            <path d={`${Array.from({ length: 9 }, (_, k) => {
              const x = CX - t.hw - 4 + ((t.hw * 2 + 8) / 8) * k;
              return `M${x} ${t.yt + 2}L${CX + (x - CX) * 1.45} ${t.ye - 2}`;
            }).join("")}`} stroke={PLUM} strokeWidth="1.4" opacity=".28" />
            <path d={eavePath(t)} fill="none" stroke={GOLD} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            {/* Bells at the eave tips and quarter points */}
            {bell(L + 3, t.ye - 15, `b0${t.i}`)}
            {bell(R - 3, t.ye - 15, `b1${t.i}`)}
            {bell(L + 66, t.ye + 1, `b2${t.i}`)}
            {bell(R - 66, t.ye + 1, `b3${t.i}`)}
            {/* A marigold garland swagged along the eave */}
            {t.i < 3 && (
              <g className="tm-garland">
                <path d={`M${L + 40} ${t.ye + 4}Q${CX} ${t.ye + 26} ${R - 40} ${t.ye + 4}`} fill="none" stroke={GOLD} strokeWidth="8" strokeLinecap="round" strokeDasharray="0 9.5" />
                <path d={`M${L + 44} ${t.ye + 8}Q${CX} ${t.ye + 30} ${R - 44} ${t.ye + 8}`} fill="none" stroke="#d6336c" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 9.5" strokeDashoffset="-4.7" />
              </g>
            )}
          </g>
        );
      })}
      {/* Gajur: lotus base, vase, rings, spire and a ball */}
      <g className="tm-gajur">
        <ellipse cx={CX} cy={fy - 2} rx="32" ry="8" fill={GOLD} />
        <path d={`M${CX - 17} ${fy - 6}Q${CX - 22} ${fy - 30} ${CX} ${fy - 36}Q${CX + 22} ${fy - 30} ${CX + 17} ${fy - 6}Z`} fill={GOLD} />
        <rect x={CX - 11} y={fy - 44} width="22" height="8" rx="3" fill={GOLD_LIGHT} />
        <ellipse cx={CX} cy={fy - 54} rx="17" ry="5" fill={GOLD} />
        <ellipse cx={CX} cy={fy - 66} rx="13" ry="4.5" fill={GOLD_LIGHT} />
        <ellipse cx={CX} cy={fy - 77} rx="9" ry="4" fill={GOLD} />
        <path d={`M${CX} ${fy - 112}L${CX + 5} ${fy - 80}H${CX - 5}Z`} fill={GOLD_LIGHT} />
        <circle cx={CX} cy={fy - 114} r="5" fill={GOLD} />
      </g>
      <g className="tm-glint" transform={`translate(${CX} ${fy - 114})`}>
        <path d="M0 -26L4 -4L26 0L4 4L0 26L-4 4L-26 0L-4 -4Z" fill="#ffffff" />
      </g>
    </svg>
  );
}
