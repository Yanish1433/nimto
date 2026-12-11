"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { framingFromRow, framingStyle, MAX_ZOOM, MIN_ZOOM, panBy, zoomTo, type Framing, type FramingColumns, type Size } from "@/lib/framing";
import { photoUrl, type EditorPhoto } from "@/lib/photos";
import type { Slot } from "@/templates/photo-slots";
import { smallButton } from "./autosave";

// Frame one photo inside the slot's real shape: drag to move, pinch or slider to zoom, arrows / + / - / 0 on a
// keyboard. Nothing is cropped: only the focal point and zoom are saved (src/lib/framing.ts).
// A full-screen sheet on phones, a dialog on wider screens.
export function PhotoAdjust({
  photo,
  title,
  slot,
  onSaved,
  onClose,
}: {
  photo: EditorPhoto;
  title: string;
  slot: Slot;
  onSaved: (framing: FramingColumns) => void;
  onClose: () => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  // null: not framed, so the design's own default.
  const [framing, setFraming] = useState<Framing | null>(() => framingFromRow(photo));
  const [natural, setNatural] = useState<Size>({ width: photo.width, height: photo.height });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const standard: Framing = { x: slot.x, y: slot.y, zoom: 1 };
  const shown = framing ?? standard;

  useEffect(() => {
    dialog.current?.showModal();
    stage.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const move = (dx: number, dy: number, factor = 1) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    setFraming((f) => {
      const from = f ?? standard;
      return panBy(factor === 1 ? from : zoomTo(from, from.zoom * factor), dx, dy, box, natural);
    });
  };
  const zoom = (value: number) => setFraming((f) => zoomTo(f ?? standard, value));

  // One pointer drags; two pinch (their distance zooms, their middle drags).
  const gesture = () => {
    const [a, b] = [...pointers.current.values()];
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, spread: 0 };
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (pointers.current.size >= 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const before = gesture();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const after = gesture();
    move(after.x - before.x, after.y - before.y, before.spread > 0 && after.spread > 0 ? after.spread / before.spread : 1);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
  };

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const step = e.shiftKey ? 0.2 : 0.04;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[e.key]) move(arrows[e.key][0] * step * box.width, arrows[e.key][1] * step * box.height);
    else if (e.key === "+" || e.key === "=") zoom(shown.zoom + 0.1);
    else if (e.key === "-" || e.key === "_") zoom(shown.zoom - 0.1);
    else if (e.key === "0") setFraming(null);
    else return;
    e.preventDefault();
  };

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/photos/${photo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ framing }),
      });
      const body = (await res.json()) as { ok?: boolean; error?: string; framing?: FramingColumns };
      if (body.ok && body.framing) {
        onSaved(body.framing);
        onClose();
        return;
      }
      setError(body.error ?? "Couldn't save the framing. Try again.");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
    setSaving(false);
  }

  const round = `${smallButton} grid size-11 shrink-0 place-items-center !p-0 text-xl`;
  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      className="m-auto h-dvh max-h-none w-full max-w-none overflow-y-auto bg-patra p-0 text-masi backdrop:bg-[#1c0f1f]/70 sm:h-auto sm:max-h-[92dvh] sm:w-[32rem] sm:rounded-2xl"
    >
      <div className="flex min-h-full flex-col gap-3 p-4">
        <div>
          <h2 id={`${id}-title`} className="font-display text-h3 leading-tight">
            {title}
          </h2>
          <p id={`${id}-help`} className="text-caption">
            Drag to move, pinch or use the slider to zoom. Keyboard: arrow keys, + and −, 0 to reset.
          </p>
        </div>
        <div className="grid flex-1 place-items-center">
          <div
            ref={stage}
            role="application"
            tabIndex={0}
            aria-label="Photo position"
            aria-describedby={`${id}-help`}
            className="relative cursor-grab touch-none overflow-hidden border-2 border-masi/40 bg-lokta select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sindoor active:cursor-grabbing"
            style={{ aspectRatio: String(slot.aspect), width: `min(100%, calc(min(52dvh, 30rem) * ${slot.aspect}))`, borderRadius: slot.radius }}
            onPointerDown={down}
            onPointerMove={drag}
            onPointerUp={up}
            onPointerCancel={up}
            onLostPointerCapture={up}
            onKeyDown={key}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the stored photo itself */}
            <img
              src={photoUrl(photo.r2_key)}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 size-full max-w-none object-cover"
              style={framingStyle(shown)}
              // Old rows may lack a size: take the picture's own.
              onLoad={(e) => {
                if (!(photo.width > 0 && photo.height > 0)) setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight });
              }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className={round} onClick={() => zoom(shown.zoom - 0.2)} disabled={shown.zoom <= MIN_ZOOM} aria-label="Zoom out">
            −
          </button>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={shown.zoom}
            onChange={(e) => zoom(Number(e.target.value))}
            aria-label="Zoom"
            aria-valuetext={`${Math.round(shown.zoom * 100)}%`}
            className="h-11 min-w-0 flex-1 accent-sindoor focus-visible:outline-2 focus-visible:outline-sindoor"
          />
          <button type="button" className={round} onClick={() => zoom(shown.zoom + 0.2)} disabled={shown.zoom >= MAX_ZOOM} aria-label="Zoom in">
            +
          </button>
        </div>
        {error && (
          <p role="alert" className="text-caption font-semibold text-sindoor">
            {error}
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className={`${smallButton} min-h-12`} onClick={() => setFraming(null)}>
            Reset
          </button>
          <button type="button" className={`${smallButton} min-h-12`} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={`${smallButton} min-h-12 !border-sindoor bg-sindoor text-white`} onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
