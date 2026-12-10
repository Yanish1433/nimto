"use client";

import { useEffect, useRef, useState } from "react";
import { KAUSHAN, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { DONE_EVENT, markOpened, PAINT_MS } from "./motion-env";

type Bi = { en: string; ne: string };

const ART = "/templates/mithila";

// The card paints itself. The closed state is the real card with nothing painted yet (mithila.css hides it under
// data-mt="closed", set before first paint by the inline script); this small layer holds the names, the resting
// brush and the plaque. A tap sets data-mt="painting": the brush sweeps down the sheet, the border draws, each
// piece's ink and then its colour arrive behind it. The animation is all CSS; this only runs the clock.
export default function Opening({ first, second }: { first: Bi; second: Bi }) {
  const [gone, setGone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const api = useRef<{ open: () => void; skip: () => void }>({ open: () => {}, skip: () => {} });

  useEffect(() => {
    const el = box.current;
    const root = el?.closest<HTMLElement>("[data-tpl]");
    if (!el || !root || root.dataset.mt !== "closed") {
      setGone(true);
      return;
    }
    const body = document.body;
    const saved = body.getAttribute("style");
    const inerted: Element[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    let locked = false;
    let done = false;

    // The brush paints the first screen, so the sheet starts at the top and stays there.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    // Keep a desktop scrollbar's room while the body is pinned, or the card moves sideways when it comes back.
    const page = document.documentElement;
    const overflowY = page.style.overflowY;
    if (window.innerWidth > page.clientWidth) page.style.overflowY = "scroll";
    // iOS ignores overflow:hidden on body: pin it with position:fixed.
    body.style.cssText += ";position:fixed;top:0;left:0;right:0;width:100%;overflow:hidden";
    locked = true;
    for (const c of Array.from(root.children)) {
      if (c !== el) {
        c.setAttribute("inert", "");
        inerted.push(c);
      }
    }
    button.current?.focus({ preventScroll: true });

    function release() {
      if (!locked) return;
      locked = false;
      if (saved === null) body.removeAttribute("style");
      else body.setAttribute("style", saved);
      page.style.overflowY = overflowY;
      inerted.forEach((c) => c.removeAttribute("inert"));
    }
    function end() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      release();
      root!.dataset.mt = "ready";
      markOpened();
      const main = root!.querySelector<HTMLElement>("main");
      main?.setAttribute("tabindex", "-1");
      main?.focus({ preventScroll: true });
      window.dispatchEvent(new Event(DONE_EVENT));
      setGone(true);
    }
    function open() {
      if (done || timer) return;
      markOpened();
      root!.dataset.mt = "painting";
      timer = setTimeout(end, PAINT_MS);
    }
    api.current = { open, skip: end };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer);
      release();
    };
  }, []);

  if (gone) return null;
  return (
    <div className="mtp-o" ref={box} role="dialog" aria-modal="true" aria-label="Wedding invitation">
      <div className="mtp-o-sheet">
        <p className="mtp-o-names" aria-hidden="true">
          <T en={first.en || first.ne} ne={first.ne} style={nameFit(first.en || first.ne, first.ne, KAUSHAN)} />
          <span className="mtp-o-amp">&amp;</span>
          <T en={second.en || second.ne} ne={second.ne} style={nameFit(second.en || second.ne, second.ne, KAUSHAN)} />
        </p>
        {[1, 2, 3].map((n) => (
          // eslint-disable-next-line @next/next/no-img-element -- a red swash left behind by the brush
          <img key={n} className={`mtp-o-stroke mtp-o-stroke-${n}`} src={`${ART}/stroke-${n}.webp`} alt="" decoding="async" />
        ))}
        <div className="mtp-o-path" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- the brush, its tip at the lower left */}
          <img className="mtp-o-brush" src={`${ART}/brush.webp`} width={277} height={480} alt="" decoding="async" />
        </div>
        <button type="button" ref={button} className="mtp-o-open" aria-label="Paint the card to open the invitation" onClick={() => api.current.open()}>
          <span className="mtp-o-hint">
            <span className="mtp-o-hint-en">Tap to paint the card</span>
            <span className="mtp-o-hint-ne" lang="ne">
              कार्डमा रङ भर्नुहोस्
            </span>
          </span>
        </button>
        <button type="button" className="mtp-o-skip" onClick={() => api.current.skip()}>
          Skip
        </button>
      </div>
    </div>
  );
}
