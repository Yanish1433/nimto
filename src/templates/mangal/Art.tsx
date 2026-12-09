// The Mangal gold art. Every image is a painted webp in public/templates/mangal/.
// Sizes in the CSS are in cqw (see mangal.css), so the markup only names the file and how wide it shows.

const BASE = "/templates/mangal";

// Intrinsic size of each file, for width/height (they reserve the space, so nothing shifts as it loads).
const DIMS = {
  corner: [900, 897],
  ganesh: [633, 900],
  bell: [351, 1000],
  peacock: [535, 965],
  kalash: [808, 1000],
  "diyo-stand": [347, 997],
  mountains: [896, 347],
  spray: [1150, 478],
  plaque: [1200, 471],
  diyo: [683, 551],
} as const;

// These also ship a half-size "-sm" file, so a phone does not download the desktop-sized one.
const HAS_SMALL = new Set<keyof typeof DIMS>(["corner", "ganesh", "kalash", "spray", "mountains", "plaque", "peacock"]);

type Props = {
  name: keyof typeof DIMS;
  className?: string;
  alt?: string;
  /** How wide it shows, in cqw of the card (the card is at most 640px wide). Picks the file by `sizes`. */
  cqw: number;
  /** Card front art: loads at once. Everything else loads when scrolled near. */
  eager?: boolean;
  /** The one image the first paint waits for. */
  priority?: boolean;
};

export function Pic({ name, className, alt = "", cqw, eager = false, priority = false }: Props) {
  const [width, height] = DIMS[name];
  const srcSet = HAS_SMALL.has(name) ? `${BASE}/${name}-sm.webp ${Math.round(width / 2)}w, ${BASE}/${name}.webp ${width}w` : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed art with its own width/height, sized in cqw by the CSS
    <img
      className={className}
      src={`${BASE}/${name}.webp`}
      srcSet={srcSet}
      sizes={srcSet ? `(min-width: 640px) ${Math.round(cqw * 6.4)}px, ${cqw}vw` : undefined}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
    />
  );
}

// The top arch: two gold lines drawn over the scene.
export function ArchLines() {
  return (
    <svg className="mg-arch" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true">
      <path
        pathLength={1}
        d="M2 70 V30 Q2 22 10 20 Q22 18 30 10 Q38 3 46 4 Q50 0 54 4 Q62 3 70 10 Q78 18 90 20 Q98 22 98 30 V70"
        fill="none"
        stroke="#e2b257"
        vectorEffect="non-scaling-stroke"
        style={{ strokeWidth: "1.5px" }}
      />
      <path
        pathLength={1}
        d="M4 70 V31 Q4 24 11 22 Q23 20 31 12 Q39 5 46 6.5 Q50 3 54 6.5 Q61 5 69 12 Q77 20 89 22 Q96 24 96 31 V70"
        fill="none"
        stroke="#e2b257"
        strokeOpacity=".45"
        vectorEffect="non-scaling-stroke"
        style={{ strokeWidth: "1px" }}
      />
    </svg>
  );
}
