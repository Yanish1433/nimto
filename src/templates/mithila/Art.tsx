// The Mithila art: painted webps in public/templates/mithila/, all built by scripts/mithila-art.mjs from the raw
// paintings. Sizes on the page are set in the CSS; width and height here only reserve the space.
import type { CSSProperties } from "react";

const BASE = "/templates/mithila";

export const DIMS = {
  "arch-frame": [444, 600],
  "bamboo-kalash": [318, 460],
  bird: [125, 150],
  "border-fish": [150, 81],
  corner: [128, 126],
  doli: [640, 457],
  "event-motif": [200, 200],
  "fish-pair": [259, 280],
  "flower-1": [67, 72],
  "flower-2": [71, 72],
  "flower-3": [70, 72],
  "flower-4": [54, 72],
  "flower-5": [64, 65],
  "flower-7": [72, 72],
  lotus: [280, 225],
  "lotus-leaf": [201, 220],
  musicians: [440, 415],
  "peacock-body": [294, 420],
  "peacock-tail": [294, 420],
  "sun-face": [400, 400],
  "sun-rays": [400, 400],
  vine: [900, 87],
} as const;

type Name = keyof typeof DIMS;

export function Pic({ name, className, eager = false }: { name: Name; className?: string; eager?: boolean }) {
  const [width, height] = DIMS[name];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed art with its own width/height, sized by the CSS
    <img className={className} src={`${BASE}/${name}.webp`} width={width} height={height} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
  );
}

// The black drawing of a painted piece. It is only displayed while the card paints itself (CSS), and being lazy it
// is only fetched then.
function Ink({ name }: { name: "arch-frame" | "corner" | "fish-pair" | "lotus" | "peacock" | "sun" }) {
  const [width, height] = name === "sun" ? DIMS["sun-face"] : name === "peacock" ? DIMS["peacock-body"] : DIMS[name];
  // eslint-disable-next-line @next/next/no-img-element -- same canvas as the colour piece above it
  return <img className="mtp-ink" src={`${BASE}/${name}-ink.webp`} width={width} height={height} alt="" loading="lazy" decoding="async" />;
}

/** at: when the brush reaches this piece, in seconds from the tap. */
export const at = (s: number) => ({ "--at": `${s}s` }) as CSSProperties;

/** A piece the opening paints: its drawing first, the colour washed in over it. */
export function Painted({ ink, layers, className, delay, eager }: { ink: Parameters<typeof Ink>[0]["name"]; layers: Name[]; className: string; delay: number; eager?: boolean }) {
  return (
    <div className={`mtp-piece mtp-painted ${className}`} style={at(delay)}>
      <div className="mtp-turn">
        <Ink name={ink} />
        {layers.map((l) => (
          <Pic key={l} name={l} className={`mtp-col mtp-art-${l}`} eager={eager} />
        ))}
      </div>
    </div>
  );
}

const LINES = ["a", "b", "c", "d"] as const;
const SIDES = ["t", "r", "b", "l"] as const;
const CORNERS = [
  ["tl", 0.35],
  ["tr", 0.75],
  ["bl", 1.4],
  ["br", 1.5],
] as const;

// The painted border, round the whole page: two double lines with the lotus vine between them and a fine hatched
// band inside, a lotus square in each corner and a fish beside it. Every size comes from the --bd-* values in the
// CSS, so the lines always meet the corner squares. Each line is its own SVG line, so the opening can draw it.
export function Border() {
  return (
    <div className="mtp-border" aria-hidden="true">
      {SIDES.map((s) => (
        <i key={s} className={`mtp-hatch mtp-hatch-${s}`} />
      ))}
      {SIDES.map((s) => (
        <i key={s} className={`mtp-run mtp-run-${s}`} />
      ))}
      {LINES.flatMap((n) =>
        SIDES.map((s) => (
          <svg key={n + s} className={`mtp-line mtp-side-${s} mtp-line-${n}`}>
            {s === "t" || s === "b" ? <line x1="0" y1="50%" x2="100%" y2="50%" /> : <line x1="50%" y1="0" x2="50%" y2="100%" />}
          </svg>
        )),
      )}
      {CORNERS.map(([c, delay]) => (
        <Painted key={c} ink="corner" layers={["corner"]} className={`mtp-corner mtp-corner-${c}`} delay={delay} />
      ))}
      {["tl-x", "tl-y", "tr-x", "tr-y", "bl-x", "bl-y", "br-x", "br-y"].map((f) => (
        <div key={f} className={`mtp-bfish mtp-bfish-${f}`}>
          <Pic name="border-fish" />
        </div>
      ))}
    </div>
  );
}
