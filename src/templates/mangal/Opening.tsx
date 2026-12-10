"use client";

import { useEffect, useRef, useState } from "react";
import { nameFit, PARISIENNE } from "../shared/name-fit";
import T from "../shared/T";
import { DONE_EVENT, markOpened, openCard, startShehnai } from "./motion-env";

type Bi = { en: string; ne: string };

// The closed card: two maroon doors, a gold ribbon with the bow, the wax seal. It is always in the server HTML but
// hidden by CSS; the inline script in Mangal.tsx sets data-mg="closed" on the root (JS on, motion allowed, first visit
// this session) and only then does it show. Opening: the bow unties, the ribbon slides off, the seal splits and falls,
// the doors swing open in 3D, gold dust bursts, then it unmounts and the card-front intro (MangalMotion) takes over.
export default function Opening({ first, second, onOpen }: { first: Bi; second: Bi; onOpen?: () => void }) {
  const [gone, setGone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const api = useRef<{ open: () => void; skip: () => void }>({ open: () => {}, skip: () => {} });
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  });

  useEffect(() => {
    const el = box.current;
    const root = el?.closest<HTMLElement>("[data-tpl]");
    if (!el || !root || root.dataset.mg !== "closed") {
      setGone(true);
      return;
    }
    const body = document.body;
    const saved = { y: window.scrollY, style: body.getAttribute("style") };
    const inerted: Element[] = [];
    let locked = false;
    let busy = false;
    let dead = false;
    let tl: { kill: () => void } | null = null;
    let stopDust = () => {};
    const gsapReady = import("gsap");

    // iOS ignores overflow:hidden on body: pin it with position:fixed and give the scroll back afterwards.
    body.style.cssText += `;position:fixed;top:-${saved.y}px;left:0;right:0;width:100%;overflow:hidden`;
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
      if (saved.style === null) body.removeAttribute("style");
      else body.setAttribute("style", saved.style);
      window.scrollTo({ top: saved.y, left: 0, behavior: "instant" });
      inerted.forEach((c) => c.removeAttribute("inert"));
    }
    function end() {
      if (dead) return;
      dead = true;
      tl?.kill();
      stopDust();
      release();
      root!.dataset.mg = "ready";
      markOpened();
      const main = root!.querySelector<HTMLElement>("main");
      main?.setAttribute("tabindex", "-1");
      main?.focus({ preventScroll: true });
      window.dispatchEvent(new Event(DONE_EVENT));
      setGone(true);
    }
    function skip() {
      if (busy) return;
      busy = true;
      end();
    }
    function open() {
      if (busy) return;
      busy = true;
      openCard({ playAudio: startShehnai, save: markOpened, onOpen: () => onOpenRef.current?.() });
      el!.classList.add("is-opening");
      gsapReady
        .then(({ gsap }) => {
          if (dead) return;
          const q = <T extends Element>(s: string) => el!.querySelector<T>(`[data-o="${s}"]`)!;
          const [doorL, doorR, ribL, ribR, bow, sealL, sealR, seal, hint, names] = [
            "door-l", "door-r", "rib-l", "rib-r", "bow", "seal-l", "seal-r", "seal", "hint", "names",
          ].map((s) => q(s));
          const t = gsap.timeline({ onComplete: end });
          tl = t;
          t.to(hint, { autoAlpha: 0, duration: 0.25 }, 0)
            .to(names, { autoAlpha: 0, y: -14, duration: 0.5, ease: "power2.in" }, 0.2)
            // the seal is pressed once, then cracks and falls in two halves
            .to(seal, { scale: 1.07, duration: 0.2, ease: "power1.inOut" }, 0)
            .to(sealL, { x: -34, y: "62vh", rotate: -26, autoAlpha: 0, duration: 1.05, ease: "power2.in" }, 0.22)
            .to(sealR, { x: 34, y: "74vh", rotate: 24, autoAlpha: 0, duration: 1.1, ease: "power2.in" }, 0.22)
            // the bow loosens, then the ribbon halves slide off sideways
            .to(bow, { scale: 0.6, rotate: -7, autoAlpha: 0, duration: 0.7, ease: "power2.in" }, 0.25)
            .to(ribL, { xPercent: -112, duration: 0.85, ease: "power3.in" }, 0.5)
            .to(ribR, { xPercent: 112, duration: 0.85, ease: "power3.in" }, 0.5)
            // the doors
            .add(() => burst(el!, (f) => (stopDust = f)), 0.9)
            .to(doorL, { rotateY: -105, duration: 1.4, ease: "power3.inOut" }, 0.85)
            .to(doorR, { rotateY: 105, duration: 1.4, ease: "power3.inOut" }, 0.85)
            .to(el!, { backgroundColor: "rgb(0 0 0 / 0)", duration: 0.6 }, 1.5)
            .to(el!, { autoAlpha: 0, duration: 0.4, ease: "power1.out" }, 2.1);
        })
        .catch(end);
    }
    api.current = { open, skip };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      dead = true;
      tl?.kill();
      stopDust();
      release();
    };
  }, []);

  if (gone) return null;
  return (
    <div className="mgo" ref={box} data-mgo="" role="dialog" aria-modal="true" aria-label="Wedding invitation">
      <div className="mgo-stage">
        <div className="mgo-door mgo-door-l" data-o="door-l" />
        <div className="mgo-door mgo-door-r" data-o="door-r" />
        <div className="mgo-rib mgo-rib-l" data-o="rib-l" />
        <div className="mgo-rib mgo-rib-r" data-o="rib-r" />
        <div className="mgo-knot" aria-hidden="true">
          <div className="mgo-bowbox">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed art, sized by the CSS */}
            <img className="mgo-bow" data-o="bow" src="/templates/mangal/bow.webp" width={565} height={914} alt="" decoding="async" />
          </div>
          <div className="mgo-sealbox" data-o="seal">
            {/* eslint-disable-next-line @next/next/no-img-element -- two halves of one image, so the seal can split */}
            <img className="mgo-seal mgo-seal-l" data-o="seal-l" src="/templates/mangal/seal.webp" width={624} height={626} alt="" decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="mgo-seal mgo-seal-r" data-o="seal-r" src="/templates/mangal/seal.webp" width={624} height={626} alt="" decoding="async" />
          </div>
        </div>
        <p className="mgo-names" data-o="names" aria-hidden="true">
          <T en={first.en} ne={first.ne} style={nameFit(first.en, first.ne, PARISIENNE)} />
          <span className="mgo-amp"> &amp; </span>
          <T en={second.en} ne={second.ne} style={nameFit(second.en, second.ne, PARISIENNE)} />
        </p>
        <button type="button" ref={button} className="mgo-open" aria-label="Open the invitation" onClick={() => api.current.open()}>
          <span className="mgo-hint" data-o="hint">
            <span className="mgo-hint-en">Tap to open</span>
            <span className="mgo-hint-ne" lang="ne">
              खोल्न थिच्नुहोस्
            </span>
          </span>
        </button>
        <button type="button" className="mgo-skip" onClick={() => api.current.skip()}>
          Skip
        </button>
      </div>
    </div>
  );
}

// Gold dust: one canvas, at most 60 particles, runs once (about 1.6s) and is removed. Returns a stop function.
const GOLDS = ["#fbe7a6", "#e2b257", "#f3d27a", "#f29a1c"];
function burst(host: HTMLElement, setStop: (f: () => void) => void) {
  const canvas = document.createElement("canvas");
  canvas.className = "mgo-dust";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = (canvas.width = Math.round(host.clientWidth * dpr));
  const h = (canvas.height = Math.round(host.clientHeight * dpr));
  const ctx = canvas.getContext("2d");
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    canvas.remove();
  };
  setStop(stop);
  if (!ctx) return stop();
  const cx = w / 2;
  const cy = h * 0.5;
  const ps = Array.from({ length: 56 }, () => {
    const a = Math.random() * Math.PI * 2;
    const v = (2 + Math.random() * 7) * dpr;
    return { x: cx, y: cy, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v - 1.5 * dpr, r: (1 + Math.random() * 2.4) * dpr, c: GOLDS[(Math.random() * GOLDS.length) | 0], life: 0.7 + Math.random() * 0.9 };
  });
  const t0 = performance.now();
  let last = t0;
  const tick = (now: number) => {
    const age = (now - t0) / 1000;
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of ps) {
      if (age > p.life) continue;
      alive = true;
      p.vx *= 0.975;
      p.vy = p.vy * 0.975 + 0.16 * dpr * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - age / p.life);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();
    }
    if (alive) raf = requestAnimationFrame(tick);
    else stop();
  };
  raf = requestAnimationFrame(tick);
}
