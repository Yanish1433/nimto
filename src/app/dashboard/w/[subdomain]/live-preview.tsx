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
// Saves that land together (autosave already waits for a pause in typing) reload once.
const RELOAD_AFTER_MS = 120;
// The crossfade from the old version to the new one, and the longest a swap waits for the new one's fonts.
const FADE_MS = 160;
const FONTS_WAIT_MS = 600;

// live: the version on screen. next: a newer one loading unseen on top of it, or fading in. Each number is one iframe.
type Frames = { live: number; next: number | null; fading: boolean; ready: boolean };

function scrollY(frame: HTMLIFrameElement | undefined): number | null {
  try {
    return frame?.contentWindow?.scrollY ?? null;
  } catch {
    return null; // Not readable (it navigated somewhere else).
  }
}

function scrollTo(frame: HTMLIFrameElement, top: number) {
  try {
    if (top) frame.contentWindow?.scrollTo({ top, behavior: "instant" });
  } catch {
    // A page we cannot read keeps its own position.
  }
}

/**
 * The couple's own page as guests will see it, in a phone beside the form. It is the editor's preview page in
 * an iframe (embed mode: no bar). After a save the new version loads in a second, unseen iframe, is scrolled to
 * the same place and then takes over, so the phone never goes blank. Wide screens keep it beside the form;
 * narrower ones get a "Live preview" button that opens it as a sheet.
 */
export function LivePreview({ subdomain }: { subdomain: string }) {
  const els = useRef(new Map<number, HTMLIFrameElement>());
  // The newest version asked for. A load that is not this one is out of date and is dropped.
  const latest = useRef(0);
  const keepY = useRef(0);
  const [wide, setWide] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [frames, setFrames] = useState<Frames>({ live: 0, next: null, fading: false, ready: false });
  // The phone's width in the sheet: as big as the screen allows, both ways (rotation and narrow phones too).
  const [sheetW, setSheetW] = useState(300);
  const src = `/dashboard/w/${encodeURIComponent(subdomain)}/preview?embed=1`;
  // The iframe only loads once someone can see it.
  const shown = wide === true || open;
  // Nothing is mounted while hidden, so the next look starts with one frame on the newest version.
  if (!shown && (frames.ready || frames.next !== null)) {
    setFrames({ live: frames.next ?? frames.live, next: null, fading: false, ready: false });
  }
  const updating = !frames.ready || (frames.next !== null && !frames.fading);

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
    const version = ++latest.current;
    setFrames((f) => {
      // A version already fading in has loaded: it is the one on screen now.
      const live = f.fading && f.next !== null ? f.next : f.live;
      const y = scrollY(els.current.get(live));
      if (y !== null) keepY.current = y;
      // A newer number replaces the unseen iframe, which drops whatever it was still loading.
      return { ...f, live, next: version, fading: false };
    });
  }, []);

  // The new version has faded in: drop the old one.
  useEffect(() => {
    if (!frames.fading) return;
    const timer = setTimeout(() => {
      setFrames((f) => (f.fading && f.next !== null ? { ...f, live: f.next, next: null, fading: false } : f));
    }, FADE_MS);
    return () => clearTimeout(timer);
  }, [frames.fading]);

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

  // One stable ref for both iframes; each says which version it is.
  const attach = useCallback((el: HTMLIFrameElement | null) => {
    if (!el) return;
    const version = Number(el.dataset.version);
    els.current.set(version, el);
    return () => {
      els.current.delete(version);
    };
  }, []);

  async function onLoad(event: React.SyntheticEvent<HTMLIFrameElement>) {
    const frame = event.currentTarget;
    const version = Number(frame.dataset.version);
    if (version === frames.live) {
      scrollTo(frame, keepY.current);
      setFrames((f) => (f.live === version ? { ...f, ready: true } : f));
      return;
    }
    if (version !== latest.current) return;
    // Read where the visible one is now, in case the couple scrolled it while this one loaded.
    const place = () => {
      keepY.current = scrollY(els.current.get(frames.live)) ?? keepY.current;
      scrollTo(frame, keepY.current);
    };
    place();
    // Text moves when the fonts arrive, so wait for them (not for ever) and one frame before showing it.
    try {
      await Promise.race([frame.contentDocument?.fonts.ready, new Promise((r) => setTimeout(r, FONTS_WAIT_MS))]);
    } catch {
      // Not readable: show it as it is.
    }
    requestAnimationFrame(() => {
      if (version !== latest.current || !els.current.has(version)) return;
      place();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setFrames((f) => {
        if (f.next !== version) return f;
        return still ? { live: version, next: null, fading: false, ready: true } : { ...f, fading: true, ready: true };
      });
    });
  }

  const phone = (width: number) => {
    const scale = width / PHONE_W;
    return (
      <div className="relative">
        <div
          className="relative overflow-hidden rounded-[34px] border-[6px] border-[#1c0f1f] bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)]"
          style={{ width: width + 12, height: PHONE_H * scale + 12 }}
        >
          {shown &&
            // Oldest first and keyed by version: React never moves a mounted iframe (moving one reloads it).
            [frames.live, ...(frames.next === null ? [] : [frames.next])].map((version) => {
              const unseen = version !== frames.live;
              return (
                <iframe
                  key={version}
                  ref={attach}
                  data-version={version}
                  src={src}
                  title="Live preview of your invitation"
                  onLoad={onLoad}
                  aria-hidden={unseen || undefined}
                  tabIndex={unseen ? -1 : undefined}
                  inert={unseen}
                  className={`absolute top-0 left-0 ${unseen ? `transition-opacity ease-out motion-reduce:transition-none ${frames.fading ? "opacity-100" : "opacity-0"}` : ""}`}
                  style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, transitionDuration: `${FADE_MS}ms` }}
                />
              );
            })}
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
