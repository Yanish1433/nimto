// One piece of text in both scripts. Hidden by shared.css according to the root's data-lang.
// A missing Nepali text shows the English in both modes.
export default function T({ en, ne }: { en: string; ne?: string }) {
  if (!ne || !ne.trim()) return <span className="tp-both">{en}</span>;
  return (
    <>
      <span className="tp-en">{en}</span>
      <span className="tp-ne" lang="ne">
        {ne}
      </span>
    </>
  );
}
