type Props = {
  /** Path without extension: an .avif and a .webp of it must exist in public/. */
  src: string;
  alt: string;
  width: number;
  height: number;
  /** A smaller copy (same name plus suffix, both formats) for narrow screens; needs sizes. */
  small?: { suffix: string; width: number };
  sizes?: string;
  /** Load at once and early: only for the first screen's picture. */
  priority?: boolean;
  className?: string;
};

/** A pre-optimised picture: AVIF first, WebP as the fallback. No runtime image service needed. */
export default function Screenshot({ src, alt, width, height, small, sizes, priority = false, className }: Props) {
  const set = (ext: string) =>
    small ? `${src}${small.suffix}.${ext} ${small.width}w, ${src}.${ext} ${width}w` : `${src}.${ext}`;
  return (
    <picture>
      <source srcSet={set("avif")} sizes={small ? sizes : undefined} type="image/avif" />
      <img
        src={`${src}.webp`}
        srcSet={small ? set("webp") : undefined}
        sizes={small ? sizes : undefined}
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
