"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { GREAT_VIBES, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { DONE_EVENT, INTRO_EVENT, latticeTiles, markOpened, openCard, ringBell } from "./motion-env";

type Bi = { en: string; ne: string };

const TILES = latticeTiles();
const ART = "/templates/lokta";

// The timeline, in ms. The CSS delays in lokta.css (.lkp-o.is-opening) match these.
const INTRO_AT = 550; // the card starts to build under the lattice, before the first diamonds go at 900
const EMBERS_AT = 700;
const FLY_AT = 1250;
const FLY_MS = 800;
const END_AT = 2100; // after the lamp has landed and the last diamond has gone

// The closed window: a carved lattice (tiki jhya) fills the screen, the unlit Sukunda stands before it and a temple
// bell hangs above. It is always in the server HTML but hidden by CSS; the inline script in Lokta.tsx sets
// data-lk="closed" on the root (JS on, motion allowed, first visit this session) and only then does it show.
// Lighting: the bell swings, the flame catches, light blooms, the lattice dissolves diamond by diamond from the
// centre, and the lamp flies to its place under the card's roof. The animation is CSS; this only runs the clock.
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
    if (!el || !root || root.dataset.lk !== "closed") {
      setGone(true);
      return;
    }
    const body = document.body;
    const saved = { y: window.scrollY, style: body.getAttribute("style") };
    const inerted: Element[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, f: () => void) => timers.push(setTimeout(f, ms));
    let locked = false;
    let busy = false;
    let dead = false;
    let stopEmbers = () => {};

    // Keep a desktop scrollbar's room while the body is pinned, or the card moves sideways when it comes back.
    const page = document.documentElement;
    const overflowY = page.style.overflowY;
    if (window.innerWidth > page.clientWidth) page.style.overflowY = "scroll";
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
      page.style.overflowY = overflowY;
      window.scrollTo({ top: saved.y, left: 0, behavior: "instant" });
      inerted.forEach((c) => c.removeAttribute("inert"));
    }
    function stop() {
      timers.forEach(clearTimeout);
      stopEmbers();
    }
    function end() {
      if (dead) return;
      dead = true;
      stop();
      release();
      root!.dataset.lk = "ready";
      markOpened();
      const main = root!.querySelector<HTMLElement>("main");
      main?.setAttribute("tabindex", "-1");
      main?.focus({ preventScroll: true });
      window.dispatchEvent(new Event(DONE_EVENT));
      setGone(true);
    }
    // The lamp flies to the card's lamp. That one is never transformed, so its box is where it will rest.
    function fly() {
      const lamp = el!.querySelector<HTMLElement>(".lkp-o-lamp");
      const target = root!.querySelector<HTMLElement>(".lkp-lamp");
      const to = target?.getBoundingClientRect();
      const from = lamp?.getBoundingClientRect();
      // No place on screen to land: fade away where it is.
      if (!lamp || !from || !to || !from.width || !to.width || to.bottom < 0 || to.top > window.innerHeight) {
        lamp?.classList.add("is-fading");
        return;
      }
      lamp.classList.add("is-flying"); // its flame grows to the card lamp's size on the way
      lamp.style.transition = `transform ${FLY_MS}ms cubic-bezier(0.55, 0, 0.2, 1)`;
      lamp.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`;
    }
    function skip() {
      if (busy) return;
      busy = true;
      end();
    }
    function open() {
      if (busy) return;
      busy = true;
      openCard({ playAudio: ringBell, save: markOpened, onOpen: () => onOpenRef.current?.() });
      el!.classList.add("is-opening");
      later(INTRO_AT, () => window.dispatchEvent(new Event(INTRO_EVENT)));
      later(EMBERS_AT, () => (stopEmbers = embers(el!, root!.querySelector(".lkp-card"))));
      later(FLY_AT, fly);
      later(END_AT, end);
    }
    api.current = { open, skip };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      dead = true;
      stop();
      release();
    };
  }, []);

  if (gone) return null;
  return (
    <div className="lkp-o" ref={box} role="dialog" aria-modal="true" aria-label="Wedding invitation">
      <div className="lkp-o-stage">
        <div className="lkp-o-lattice" aria-hidden="true">
          {TILES.map((t) => (
            <i key={`${t.i}-${t.j}`} className="lkp-o-tile" style={{ "--i": t.i, "--j": t.j, "--d": `${t.delay}ms` } as CSSProperties} />
          ))}
        </div>
        <div className="lkp-o-surround" aria-hidden="true" />
        <div className="lkp-o-glow" aria-hidden="true" />
        <div className="lkp-o-bell" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed art, sized by the CSS */}
          <img src={`${ART}/bell-sm.webp`} width={160} height={318} alt="" decoding="async" />
        </div>
        <p className="lkp-o-names" aria-hidden="true">
          <T en={first.en} ne={first.ne} style={nameFit(first.en, first.ne, GREAT_VIBES)} />
          {/* the line may break between the names, not inside one */}
          <wbr />
          <span className="lkp-o-amp">&amp;</span>
          <wbr />
          <T en={second.en} ne={second.ne} style={nameFit(second.en, second.ne, GREAT_VIBES)} />
        </p>
        <div className="lkp-o-lamp" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- the lamp before it is lit */}
          <img className="lkp-o-unlit" src={`${ART}/lamp-unlit.webp`} width={435} height={800} alt="" decoding="async" />
          {/* eslint-disable-next-line @next/next/no-img-element -- the same lamp, lit, fades in over it */}
          <img className="lkp-o-lit" src={`${ART}/lamp.webp`} width={435} height={800} alt="" decoding="async" />
          <span className="lkp-lampflame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${ART}/lamp-flame.webp`} width={40} height={80} alt="" decoding="async" />
          </span>
        </div>
        <button type="button" ref={button} className="lkp-o-open" aria-label="Light the lamp to open the invitation" onClick={() => api.current.open()}>
          <span className="lkp-o-hint">
            <span className="lkp-o-hint-en">Tap to light the lamp</span>
            <span className="lkp-o-hint-ne" lang="ne">
              दियो बाल्नुहोस्
            </span>
          </span>
        </button>
        <button type="button" className="lkp-o-skip" onClick={() => api.current.skip()}>
          Skip
        </button>
      </div>
    </div>
  );
}

// Warm embers drifting up along the side margins of the card only, never over its text. One canvas, 32 specks,
// about 1.4s, then it is removed. Returns a stop function.
const WARM = ["#ffd98a", "#ffb347", "#f29a1c", "#fbe7a6"];
function embers(host: HTMLElement, card: Element | null): () => void {
  const canvas = document.createElement("canvas");
  canvas.className = "lkp-o-embers";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = host.clientWidth;
  const H = host.clientHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext("2d");
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    canvas.remove();
  };
  if (!ctx) {
    stop();
    return stop;
  }
  ctx.scale(dpr, dpr);
  const r = card?.getBoundingClientRect();
  const left = r?.left ?? 0;
  const width = r?.width ?? W;
  const edge = width * 0.13;
  const ps = Array.from({ length: 32 }, (_, i) => ({
    x: i % 2 ? left + 4 + Math.random() * (edge - 8) : left + width - 4 - Math.random() * (edge - 8),
    y: H * (0.45 + Math.random() * 0.5),
    vy: 55 + Math.random() * 120,
    phase: Math.random() * 6.28,
    r: 1 + Math.random() * 2,
    c: WARM[i % WARM.length],
    born: Math.random() * 0.35,
    life: 0.7 + Math.random() * 0.45,
  }));
  const t0 = performance.now();
  const tick = (now: number) => {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    let alive = false;
    for (const p of ps) {
      const age = t - p.born;
      if (age > p.life) continue;
      alive = true;
      if (age < 0) continue;
      ctx.globalAlpha = Math.sin(Math.PI * (age / p.life));
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.phase + age * 4) * 4, p.y - p.vy * age, p.r, 0, 6.2832);
      ctx.fill();
    }
    if (alive) raf = requestAnimationFrame(tick);
    else stop();
  };
  raf = requestAnimationFrame(tick);
  return stop;
}
