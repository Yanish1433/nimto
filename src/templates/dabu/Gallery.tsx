"use client";

import { useEffect, useRef, useState } from "react";
import type { WeddingPhoto } from "@/lib/wedding";

// Photo gallery in a bento: groups of three (one wide photo over two rows beside two stacked
// tiles on a desktop; a wide photo and two squares on a phone), a lone leftover fills the row.
// Tapping a photo opens a lightbox in a native <dialog>: Esc closes, arrow keys step, focus returns
// to the tile, the page behind doesn't scroll. No dependency.
// NOTE: per-template copy (templates can't share files yet). Merge into one shared Lightbox later.
type Props = { photos: WeddingPhoto[]; alt: string; labels: { open: string; close: string; prev: string; next: string } };

function groupsOf(photos: WeddingPhoto[]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < photos.length; i += 3) out.push(photos.slice(i, i + 3).map((_, k) => i + k));
  return out;
}

export default function Gallery({ photos, alt, labels }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const count = photos.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (index !== null && dialog && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    }
  }, [index]);

  // If the page unmounts with the lightbox open, give the scroll back.
  useEffect(
    () => () => {
      document.documentElement.style.overflow = "";
    },
    [],
  );

  const step = (by: number) => setIndex((i) => (i === null ? i : (i + by + count) % count));
  const photo = index === null ? null : photos[index];

  return (
    <>
      {groupsOf(photos).map((group, g) => (
        <div key={g} className={`db-bento db-bento-${group.length}${g % 2 ? " db-bento-flip" : ""}`}>
          {group.map((i, k) => (
            <button
              key={i}
              type="button"
              className={k === 0 && group.length > 1 ? "db-tile db-tile-wide" : "db-tile"}
              aria-label={`${labels.open} ${i + 1} / ${count}`}
              onClick={(e) => {
                openerRef.current = e.currentTarget;
                setIndex(i);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[i].url} alt={`${alt}, ${i + 1}`} width={photos[i].width} height={photos[i].height} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      ))}

      <dialog
        ref={dialogRef}
        className="db-lb"
        aria-label={alt}
        onClose={() => {
          document.documentElement.style.overflow = "";
          setIndex(null);
          openerRef.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          else if (e.key === "ArrowLeft") step(-1);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
      >
        {photo && index !== null && (
          <div className="db-lb-stage" onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={`${alt}, ${index + 1}`} width={photo.width} height={photo.height} />
            <p className="db-lb-count" aria-live="polite">
              {index + 1} / {count}
            </p>
          </div>
        )}
        <button type="button" className="db-lb-btn db-lb-close" aria-label={labels.close} onClick={() => dialogRef.current?.close()} autoFocus>
          ×
        </button>
        {count > 1 && (
          <>
            <button type="button" className="db-lb-btn db-lb-prev" aria-label={labels.prev} onClick={() => step(-1)}>
              ‹
            </button>
            <button type="button" className="db-lb-btn db-lb-next" aria-label={labels.next} onClick={() => step(1)}>
              ›
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
