"use client";

import { useEffect, useRef, useState } from "react";
import type { WeddingPhoto } from "@/lib/wedding";

// The photo gallery shared by the templates: a bento grid, and a simple lightbox on tap.
// Desktop: two columns 1.4fr 1fr; each group of three is one wide photo spanning two rows beside two
// stacked tiles. Mobile: a wide photo, then two squares, repeating. The template styles it through the
// --tp-g-* variables in shared.css. Uses a native <dialog>, so Esc, focus and the backdrop work as expected.
export default function Gallery({ photos, label }: { photos: WeddingPhoto[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  if (photos.length === 0) return null;
  const n = photos.length;
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + n) % n));
  const current = open === null ? null : photos[open];

  return (
    <>
      <ul className="tp-grid">
        {photos.map((p, i) => (
          <li key={`${p.url}-${i}`} className="tp-cell">
            <button type="button" className="tp-tile" onClick={() => setOpen(i)} aria-label={`${label} ${i + 1} of ${n}, open larger`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload */}
              <img src={p.url} alt="" width={p.width} height={p.height} loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className="tp-lightbox"
        aria-label={`${label}, larger view`}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setOpen(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {current && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload */}
            <img src={current.url} alt={`${label} ${(open ?? 0) + 1} of ${n}`} width={current.width} height={current.height} />
          </figure>
        )}
        <button type="button" className="tp-lb-close" onClick={() => setOpen(null)} aria-label="Close">
          ×
        </button>
        {n > 1 && (
          <>
            <button type="button" className="tp-lb-prev" onClick={() => step(-1)} aria-label="Previous photo">
              ‹
            </button>
            <button type="button" className="tp-lb-next" onClick={() => step(1)} aria-label="Next photo">
              ›
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
