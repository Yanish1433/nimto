import type { CSSProperties } from "react";

// One piece of text in both scripts. Hidden by shared.css according to the root's data-lang.
// A missing Nepali text shows the English in both modes.
// style: for the couple's names, the sizes from nameFit.
export default function T({ en, ne, style }: { en: string; ne?: string; style?: CSSProperties }) {
  if (!ne || !ne.trim())
    return (
      <span className="tp-both" style={style}>
        {en}
      </span>
    );
  return (
    <>
      <span className="tp-en" style={style}>
        {en}
      </span>
      <span className="tp-ne" lang="ne" style={style}>
        {ne}
      </span>
    </>
  );
}
