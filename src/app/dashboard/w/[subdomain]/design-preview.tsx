"use client";

import { useEffect, useRef } from "react";

// A small phone preview that pops up beside the design picker: the same screenshot the landing page shows
// (public/marketing/<id>-phone). It does not take focus or block the form; Escape, the close button or a
// click outside the picker closes it.
export function DesignPreview({
  design,
  onClose,
  keepOpenWithin,
}: {
  design: { id: string; name: string; locked: boolean } | null;
  onClose: () => void;
  // Clicks inside this element (the picker) swap the preview instead of closing it.
  keepOpenWithin: React.RefObject<HTMLElement | null>;
}) {
  const panel = useRef<HTMLElement>(null);
  const open = design !== null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panel.current?.contains(target) || keepOpenWithin.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, onClose, keepOpenWithin]);

  if (!design) return null;
  const src = `/marketing/${design.id}-phone`;
  return (
    <aside
      ref={panel}
      aria-label={`Preview of ${design.name}`}
      // The key replays the pop-in when another design is picked.
      key={design.id}
      className="design-preview fixed right-4 bottom-4 z-50 w-[188px] rounded-xl border-2 border-masi/30 bg-patra p-2.5 shadow-[0_18px_40px_-12px_rgba(40,20,10,0.45)] max-sm:right-1/2 max-sm:bottom-20 max-sm:translate-x-1/2"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="min-w-0 text-caption leading-tight">
          <span className="block">Preview</span>
          <strong className="block truncate">{design.name}</strong>
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="grid size-8 shrink-0 place-items-center rounded-full border border-masi/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 3l8 8M11 3l-8 8" />
          </svg>
        </button>
      </div>
      <div className="overflow-hidden rounded-[18px] border-[3px] border-[#2a1d16] bg-lokta">
        <picture>
          <source srcSet={`${src}.avif`} type="image/avif" />
          <img
            src={`${src}.webp`}
            alt={`How ${design.name} looks on a phone`}
            width={390}
            height={844}
            className="block h-auto w-full"
          />
        </picture>
      </div>
      {design.locked && (
        <p className="mt-2 text-caption font-semibold">Premium design, locked</p>
      )}
    </aside>
  );
}
