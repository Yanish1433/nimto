// The Paubha art: webps in public/templates/paubha/, all built by scripts/paubha-art.mjs from the raw paintings.
// Sizes on the page are set in the CSS; width and height here only reserve the space.
import type { CSSProperties } from "react";

const BASE = "/templates/paubha";

export const DIMS = {
  buddha: [754, 754],
  "cloud-blue": [560, 244],
  "cloud-red": [560, 294],
  conch: [331, 360],
  corner: [236, 240],
  "endless-knot": [280, 360],
  "fish-pair": [360, 336],
  "flame-ring": [960, 960],
  lotus: [360, 276],
  "lotus-divider": [640, 132],
  "mandala-ring": [960, 960],
  parasol: [308, 360],
  vase: [177, 360],
} as const;

type Name = keyof typeof DIMS;

export function Pic({ name, className, eager = false, style }: { name: Name; className?: string; eager?: boolean; style?: CSSProperties }) {
  const [width, height] = DIMS[name];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed art with its own width/height, sized by the CSS
    <img className={className} style={style} src={`${BASE}/${name}.webp`} width={width} height={height} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
  );
}

/**
 * One layer of the painting. Each wrapper owns one transform, so they never overwrite each other:
 * .pbh-layer places it, .pbh-px follows the pointer (depth = pixels of travel, negative moves against it),
 * .pbh-spin answers the scroll, and the image plays the opening's CSS keyframes.
 * at: when a symbol arrives in the opening, in seconds from the tap.
 */
export function Layer({ name, spot, depth, at }: { name: Name; spot: string; depth: number; at?: number }) {
  const style = at === undefined ? undefined : ({ "--at": `${at}s` } as CSSProperties);
  return (
    <div className={`pbh-layer pbh-${spot}${at === undefined ? "" : " pbh-symbol"}`}>
      <div className="pbh-px" data-depth={depth}>
        <div className="pbh-spin">
          <Pic name={name} eager style={style} />
        </div>
      </div>
    </div>
  );
}

// The painting: the clouds, the two rings with the Buddha in their middle, and the symbols round them.
export function Painting() {
  return (
    <div className="pbh-paint" aria-hidden="true">
      <div className="pbh-tilt">
        <Layer name="cloud-blue" spot="cloud-l" depth={14} />
        <Layer name="cloud-red" spot="cloud-r" depth={14} />
        <Layer name="flame-ring" spot="flame" depth={5} />
        <Layer name="mandala-ring" spot="mandala" depth={5} />
        <div className="pbh-layer pbh-heart">
          <div className="pbh-px" data-depth={5}>
            <i className="pbh-disc" />
            <i className="pbh-halo" />
          </div>
        </div>
        <Layer name="buddha" spot="buddha" depth={-2} />
        <Layer name="endless-knot" spot="knot" depth={8} at={1.9} />
        <Layer name="conch" spot="conch" depth={8} at={1.96} />
        <Layer name="vase" spot="vase-l" depth={8} at={2.02} />
        <Layer name="vase" spot="vase-r" depth={8} at={2.08} />
        <Layer name="parasol" spot="parasol" depth={8} at={2.14} />
        <Layer name="fish-pair" spot="fish" depth={8} at={2.2} />
        <Layer name="lotus" spot="lotus-l" depth={8} at={2.26} />
        <Layer name="lotus" spot="lotus-r" depth={8} at={2.32} />
      </div>
    </div>
  );
}

export function Divider({ eager = false }: { eager?: boolean }) {
  return (
    <div className="pbh-divider" aria-hidden="true">
      <Pic name="lotus-divider" eager={eager} />
    </div>
  );
}

export function Corners() {
  return (
    <>
      {["tl", "tr", "bl", "br"].map((c) => (
        <Pic key={c} name="corner" className={`pbh-corner pbh-corner-${c}`} eager />
      ))}
    </>
  );
}
