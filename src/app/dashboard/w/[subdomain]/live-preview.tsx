"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Any part of the editor calls this after a save went through; the live preview then reloads.
const STALE = "nimto:preview-stale";
export function markPreviewStale() {
  window.dispatchEvent(new Event(STALE));
}

// The phone the template lays itself out in (the same 390 x 844 as the landing page's sample).
const PHONE_W = 390;
const PHONE_H = 844;
// After the last save in a burst, wait this long before reloading, so typing a name reloads once.
const RELOAD_AFTER_MS = 350;

/**
 * The couple's own page as guests will see it, in a phone beside the form. It is the editor's preview page in
 * an iframe (embed mode: no bar), reloaded after every save, keeping the scroll position. Wide screens keep it
 * beside the form; narrower ones get a "Live preview" button that opens it as a sheet.
 */
export function LivePreview({ subdomain }: { subdomain: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const keepY = useRef(0);
  const [wide, setWide] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(true);
  // The phone's width in the sheet: as big as the screen allows, both ways (rotation and narrow phones too).
  const [sheetW, setSheetW] = useState(300);
  const src = `/dashboard/w/${encodeURIComponent(subdomain)}/preview?embed=1`;
  // The iframe only loads once someone can see it.
  const shown = wide === true || open;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1100px)");
    const apply = () => {
      setWide(mq.matches);
      // 44px of padding and frame across; 140px down for the button below it.
      const byWidth = window.innerWidth - 44;
      const byHeight = ((window.innerHeight - 140) * PHONE_W) / PHONE_H;
      setSheetW(Math.round(Math.max(200, Math.min(360, byWidth, byHeight))));
    };
    apply();
    mq.addEventListener("change", apply);
    window.addEventListener("resize", apply);
    return () => {
      mq.removeEventListener("change", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);

  const reload = useCallback(() => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    try {
      keepY.current = win.scrollY;
      setUpdating(true);
      win.location.reload();
    } catch {
      // Not readable (it navigated somewhere else): start it again at the preview.
      if (frame.current) frame.current.src = src;
    }
  }, [src]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onStale = () => {
      clearTimeout(timer);
      timer = setTimeout(reload, RELOAD_AFTER_MS);
    };
    window.addEventListener(STALE, onStale);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(STALE, onStale);
    };
  }, [reload]);

  // The sheet: Escape closes it and the page behind does not scroll.
  useEffect(() => {
    if (!open || wide) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, wide]);

  function onLoad() {
    const win = frame.current?.contentWindow;
    try {
      if (win && keepY.current) win.scrollTo({ top: keepY.current, behavior: "instant" });
    } catch {
      // Ignore: a page we cannot read keeps its own position.
    }
    setUpdating(false);
  }

  const phone = (width: number) => {
    const scale = width / PHONE_W;
    return (
      <div className="relative">
        <div
          className="overflow-hidden rounded-[34px] border-[6px] border-[#1c0f1f] bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)]"
          style={{ width: width + 12, height: PHONE_H * scale + 12 }}
        >
          {shown && (
            <iframe
              ref={frame}
              src={src}
              title="Live preview of your invitation"
              onLoad={onLoad}
              style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0 }}
            />
          )}
        </div>
        <p
          aria-live="polite"
          className={`absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#1c0f1f]/85 px-3 py-1 text-caption font-semibold text-white transition-opacity ${updating ? "opacity-100" : "opacity-0"}`}
        >
          {updating ? "Updating…" : ""}
        </p>
      </div>
    );
  };

  if (wide === null) return null;

  if (wide) {
    return (
      <aside aria-label="Live preview" className="sticky top-6 self-start pt-8">
        <p className="mb-2 text-center text-caption font-semibold text-white">Live preview · updates as you type</p>
        {phone(330)}
        <a
          href={`/dashboard/w/${encodeURIComponent(subdomain)}/preview`}
          target="_blank"
          rel="noopener"
          className="mt-3 block text-center text-caption font-semibold text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]"
        >
          Open full preview
        </a>
      </aside>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="live-preview-sheet"
        className="app-btn fixed right-4 bottom-4 z-40 min-h-12 rounded-full px-5 py-3 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]"
      >
        Live preview
      </button>
      <div
        id="live-preview-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Live preview"
        hidden={!open}
        className="fixed inset-0 z-50 bg-[#1c0f1f]/70"
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
      >
        <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
          {phone(sheetW)}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-11 rounded-full bg-white px-6 py-2 font-semibold text-[#1c0f1f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]"
          >
            Back to editing
          </button>
        </div>
      </div>
    </>
  );
}
