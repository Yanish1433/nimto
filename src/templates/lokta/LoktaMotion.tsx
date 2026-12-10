"use client";

import { useEffect, useState } from "react";
import { BELL_SRC, bellPlaying, DONE_EVENT, onBellChange, pauseBell, toggleBell } from "./motion-env";

// The card-front intro and the scroll scenes, with GSAP and ScrollTrigger loaded on demand. It starts once the
// opening is gone (or at once on a second visit). Start states live in lokta.css under [data-lkm], which the inline
// script only sets when JS runs and motion is allowed: with JS off, or with reduced motion, nothing here runs and
// the whole card is simply there. If GSAP cannot load, [data-lkm] is removed and the card shows as it is.
export default function LoktaMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-tpl="lokta"]');
    if (!root || !root.hasAttribute("data-lkm")) return;
    let cancelled = false;
    let revert = () => {};
    const stops: (() => void)[] = [];
    const show = () => root.removeAttribute("data-lkm");

    async function start() {
      try {
        const load = Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
        const [{ gsap }, { ScrollTrigger }] = await Promise.race([
          load,
          new Promise<never>((_, no) => setTimeout(() => no(new Error("gsap timeout")), 10000)),
        ]);
        await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1200))]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => build(gsap, ScrollTrigger, root!, stops), root!);
        revert = () => ctx.revert();
        ScrollTrigger.refresh();
        document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
      } catch {
        if (!cancelled) show();
      }
    }

    if (root.dataset.lk === "closed") {
      // Fetch GSAP while the window is still shut, so the roof comes down as soon as it clears.
      void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).catch(() => {});
      window.addEventListener(DONE_EVENT, start, { once: true });
    } else void start();

    const onVis = () => {
      root.classList.toggle("lkp-hidden", document.hidden);
      if (document.hidden) pauseBell();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.removeEventListener(DONE_EVENT, start);
      document.removeEventListener("visibilitychange", onVis);
      stops.forEach((f) => f());
      revert();
    };
  }, []);

  return BELL_SRC ? <BellButton /> : null;
}

type GSAP = typeof import("gsap").gsap;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;

// How long the intro takes to reach the text: scroll scenes already on screen at the start wait for it.
const INTRO = 2.2;

function build(gsap: GSAP, ScrollTrigger: ST, root: HTMLElement, stops: (() => void)[]) {
  const $$ = (s: string) => gsap.utils.toArray<HTMLElement>(s, root);
  const one = (s: string) => root.querySelector<HTMLElement>(s);
  const r = (one(".lkp-card")?.clientWidth ?? 390) / 756; // one reference-card pixel
  const waitFor = (el: Element, extra: number) => (el.getBoundingClientRect().top < window.innerHeight * 0.95 ? INTRO + extra : 0);

  // Loops (flames, bells, garlands, shimmer) are CSS and run only while their block is on screen.
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("lkp-live", e.isIntersecting)), { rootMargin: "60px 0px" });
  $$(".lkp-top, .lkp-shubh, .lkp-diyos").forEach((el) => io.observe(el));
  stops.push(() => io.disconnect());

  // ---- 1. the card front: the roof comes down, the struts swing out, the pillars rise.
  gsap
    .timeline({ defaults: { ease: "power3.out" } })
    .fromTo(".lkp-roof", { autoAlpha: 0, y: -150 * r }, { autoAlpha: 1, y: 0, duration: 1.2 }, 0)
    .fromTo(".lkp-pillar", { autoAlpha: 0, y: 90 * r, clipPath: "inset(100% 0 0 0)" }, { autoAlpha: 1, y: 0, clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "power2.out" }, 0.25)
    .fromTo(".lkp-beam", { autoAlpha: 0, scaleX: 0.2 }, { autoAlpha: 1, scaleX: 1, duration: 0.8 }, 0.55)
    // each strut turns on its foot, against its pillar
    .fromTo(".lkp-bracket", { autoAlpha: 0, rotate: (i) => (i ? 1 : -1) * 62 }, { autoAlpha: 1, rotate: 0, duration: 1.1, ease: "back.out(1.4)" }, 0.85)
    .fromTo(".lkp-strand", { autoAlpha: 0, y: -80 * r, scaleY: 0.35 }, { autoAlpha: 1, y: 0, scaleY: 1, duration: 1.4, ease: "elastic.out(1, 0.6)", stagger: 0.12 }, 1)
    .fromTo(".lkp-hang", { autoAlpha: 0, rotate: (i) => (i ? -1 : 1) * 24 }, { autoAlpha: 1, rotate: 0, duration: 1.2, ease: "elastic.out(1, 0.4)" }, 1.2)
    .add(() => root.classList.add("lkp-settled"), 2.4)
    .fromTo(".lkp-lotus", { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 1, scale: 1, duration: 0.9, ease: "back.out(1.8)" }, 1.5)
    .fromTo(".lkp-shubh", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8 }, 1.8)
    .add(() => root.classList.add("lkp-shine"), 2.4)
    .fromTo(".lkp-in", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8 }, 2.15);

  // ---- 2. scroll scenes
  // The names write in, left to right; the wipe leaves room for the swashes and matras. Then the curls draw out.
  const names = one(".lkp-names");
  if (names) {
    gsap.set(".lkp-nm", { clipPath: "inset(-20% 100% -20% 0)" });
    gsap.set(".lkp-flourish path", { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap
      .timeline({ delay: waitFor(names, 0.2), scrollTrigger: { trigger: names, start: "top 82%", once: true } })
      .to(".lkp-nm", { clipPath: "inset(-20% -12% -20% -12%)", duration: 1.1, ease: "power2.inOut", stagger: 0.55 }, 0)
      .fromTo(".lkp-amp", { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "back.out(2)" }, 0.6)
      .to(".lkp-flourish path", { strokeDashoffset: 0, duration: 1, ease: "power2.out" }, 0.9);
  }

  // Parents, date, venue, families: one by one.
  const lines = $$(".lkp-st");
  if (lines.length) {
    gsap.fromTo(
      lines,
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.14, delay: waitFor(lines[0], 1), scrollTrigger: { trigger: lines[0], start: "top 90%", once: true } },
    );
  }

  // The bottom of the card: corner plates and studs turn a quarter and settle, the diyos light from the centre out.
  const sill = one(".lkp-sill");
  if (sill) {
    const wait = waitFor(sill, 0.6);
    ScrollTrigger.create({
      trigger: sill,
      start: "top 96%",
      once: true,
      onEnter: () => {
        gsap.fromTo(".lkp-corner, .lkp-stud", { rotate: -90, scale: 0.6, autoAlpha: 0 }, { rotate: 0, scale: 1, autoAlpha: 1, duration: 1, ease: "back.out(1.6)", stagger: 0.08, delay: wait });
        gsap.delayedCall(wait + 0.3, () => sill.classList.add("lkp-lit"));
      },
    });
  }

  // Everything below the card: a soft rise.
  ScrollTrigger.batch(".lkp-rv", {
    start: "top 92%",
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, overwrite: true }),
  });
  ScrollTrigger.batch(".lkp-gallery .tp-cell", {
    start: "top 92%",
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.12, overwrite: true }),
  });
}

function BellButton() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(bellPlaying());
    sync();
    return onBellChange(sync);
  }, []);
  return (
    <button type="button" className="lkp-sound" aria-pressed={on} aria-label={on ? "Mute the temple bell" : "Ring the temple bell"} onClick={toggleBell}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 17c1.5-2 1-5 2-8a4 4 0 0 1 8 0c1 3 .5 6 2 8H6zM10 20a2 2 0 0 0 4 0M12 3v2" />
      </svg>
    </button>
  );
}
