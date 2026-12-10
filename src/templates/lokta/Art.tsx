// The Lokta art: painted webps in public/templates/lokta/ (the small and cut-up ones come from
// scripts/lokta-art.mjs). Sizes are set in the CSS; width and height here only reserve the space.

const BASE = "/templates/lokta";

const DIMS = {
  roof: [1294, 708],
  "roof-sm": [820, 449],
  lamp: [435, 800],
  "lamp-flame": [40, 80],
  "pillar-slim": [130, 1100],
  "bracket-sm": [320, 315],
  "corner-sm": [128, 128],
  "lotus-sm": [200, 223],
  "bell-sm": [160, 318],
  "kalash-sm": [240, 298],
  "marigold-sm": [640, 240],
  strand: [80, 650],
  flower: [66, 66],
  "diyo-unlit": [200, 171],
  "diyo-flame": [40, 110],
} as const;

type Props = {
  name: keyof typeof DIMS;
  className?: string;
  alt?: string;
  /** Only the roof and the lamp load at once; everything else loads when scrolled near. */
  eager?: boolean;
  priority?: boolean;
};

export function Pic({ name, className, alt = "", eager = false, priority = false }: Props) {
  const [width, height] = DIMS[name];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed art with its own width/height, sized by the CSS
    <img className={className} src={`${BASE}/${name}.webp`} width={width} height={height} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined} />
  );
}

// The roof is the whole header. A phone gets the 820px file; sharp desktop screens get the full one.
export function Roof() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed art with srcset and its own width/height
    <img
      className="lkp-roof"
      src={`${BASE}/roof.webp`}
      srcSet={`${BASE}/roof-sm.webp 820w, ${BASE}/roof.webp 1294w`}
      sizes="(min-width: 640px) 624px, 97vw"
      width={1294}
      height={708}
      alt=""
      loading="eager"
      fetchPriority="high"
      decoding="async"
    />
  );
}

// The two gold curls beside the "&". Each path starts at the "&" end, so drawing it grows outwards.
export function Flourish({ side }: { side: "l" | "r" }) {
  return (
    <svg className={`lkp-flourish lkp-flourish-${side}`} viewBox="0 0 90 28" aria-hidden="true">
      <path pathLength={1} d="M88 14 C70 14 62 4 46 5 C32 6 28 20 40 21 C50 22 52 11 43 11 M88 14 C68 16 52 27 32 23 C18 20 12 12 2 15" />
    </svg>
  );
}
