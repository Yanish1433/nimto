type Props = {
  /** Path without extension: an .avif and a .webp of it must exist in public/. */
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Load at once and early: only for the first screen's picture. */
  priority?: boolean;
  className?: string;
};

/** A pre-optimised picture: AVIF first, WebP as the fallback. No runtime image service needed. */
export default function Screenshot({ src, alt, width, height, priority = false, className }: Props) {
  return (
    <picture>
      <source srcSet={`${src}.avif`} type="image/avif" />
      <img
        src={`${src}.webp`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={className}
      />
    </picture>
  );
}
