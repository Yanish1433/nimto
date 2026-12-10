"use client";

import { useEffect, useRef, useState } from "react";
import { ALLURA, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { DONE_EVENT, markOpened, PAINT_MS, rollAt, ROLL_MS } from "./motion-env";

type Bi = { en: string; ne: string };

// The scroll unrolls. The closed state is the real card, rolled up (paubha.css clips .pbh-first to nothing under
// data-pb="closed", set before first paint by the inline script); this small layer holds the names and the plaque.
// A tap sets data-pb="opening" and one number, --pb-roll, goes from 0 to 1: both the clip that shows the painting
// and the place of the lower rod read it, so they cannot drift apart. The rings, glow and symbols are CSS.
export default function Opening({ first, second }: { first: Bi; second: Bi }) {
  const [gone, setGone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const api = useRef<{ open: () => void; skip: () => void }>({ open: () => {}, skip: () => {} });

  useEffect(() => {
    const el = box.current;
    const root = el?.closest<HTMLElement>("[data-tpl]");
    if (!el || !root || root.dataset.pb !== "closed") {
      setGone(true);
      return;
    }
    const body = document.body;
    const saved = body.getAttribute("style");
    const inerted: Element[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let locked = false;
    let done = false;

    // The scroll unrolls from the top, so the page starts there and stays there.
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
      cancelAnimationFrame(frame);
      release();
      root!.dataset.pb = "ready";
      root!.style.removeProperty("--pb-roll");
      root!.style.removeProperty("--pb-dist");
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
      const firstScreen = root!.querySelector<HTMLElement>(".pbh-first");
      root!.style.setProperty("--pb-dist", `${firstScreen?.offsetHeight ?? window.innerHeight}px`);
      root!.style.setProperty("--pb-roll", "0");
      root!.dataset.pb = "opening";
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = now - start;
        root!.style.setProperty("--pb-roll", rollAt(t).toFixed(4));
        if (t < ROLL_MS && !done) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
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
      cancelAnimationFrame(frame);
      release();
    };
  }, []);

  if (gone) return null;
  return (
    <div className="pbh-o" ref={box} role="dialog" aria-modal="true" aria-label="Wedding invitation">
      <button type="button" ref={button} className="pbh-o-open" aria-label="Unroll the scroll to open the invitation" onClick={() => api.current.open()}>
        <span className="pbh-o-names" aria-hidden="true">
          <T en={first.en || first.ne} ne={first.ne} style={nameFit(first.en || first.ne, first.ne, ALLURA)} />
          <span className="pbh-o-amp">&amp;</span>
          <T en={second.en || second.ne} ne={second.ne} style={nameFit(second.en || second.ne, second.ne, ALLURA)} />
        </span>
        <span className="pbh-o-hint">
          <span>Tap to unroll</span>
          <span lang="ne">खोल्नुहोस्</span>
        </span>
      </button>
      <button type="button" className="pbh-o-skip" onClick={() => api.current.skip()}>
        Skip
      </button>
    </div>
  );
}
