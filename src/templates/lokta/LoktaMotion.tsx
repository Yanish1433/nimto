"use client";

import { useEffect, useState } from "react";
import { BELL_SRC, bellPlaying, DONE_EVENT, INTRO_EVENT, onBellChange, pauseBell, showFront, toggleBell } from "./motion-env";

// The card-front intro and the scroll scenes, with GSAP and ScrollTrigger loaded on demand. The intro runs under the
// opening, as the lattice starts to clear (or at once on a second visit); the scroll scenes wait until the opening is
// gone, because no ScrollTrigger may be made while the body is pinned. Start states live in lokta.css under
// [data-lkm], which the inline script only sets when JS runs and motion is allowed: with JS off, or with reduced
// motion, nothing here runs and the whole card is simply there. If GSAP cannot load, [data-lkm] is removed.
export default function LoktaMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-tpl="lokta"]');
    if (!root || !root.hasAttribute("data-lkm")) return;
    let cancelled = false;
    let lib: Lib | null = null;
    let front: Front | null = null; // set once the card front is on its way, animated or plain
    const stops: (() => void)[] = [];

    // Fetched at once, while the window is still shut.
    const load = Promise.race([
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("gsap timeout")), 10000)),
    ]).then(([g, s]) => (lib = { gsap: g.gsap, ScrollTrigger: s.ScrollTrigger }));
    load.catch(() => {});

    // from: seconds of the intro to jump over, so a skipped opening lands on a card that already has its words.
    function playFront(from: number) {
      if (front || cancelled) return;
      const f: Front = { at: null, names: false };
      showFront(root!, lib, ({ gsap }) => {
        const ctx = gsap.context(() => (f.names = intro(gsap, root!, from)), root!);
        stops.push(() => ctx.revert());
        f.at = performance.now() - from * 1000;
      });
      front = f;
    }
    async function playScenes() {
      try {
        const { gsap, ScrollTrigger } = lib ?? (await load);
        if (cancelled || !front) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => scenes(gsap, ScrollTrigger, root!, front!, stops), root!);
        stops.push(() => ctx.revert());
        ScrollTrigger.refresh();
        document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
      } catch {
        if (!cancelled) root!.removeAttribute("data-lkm");
      }
    }
    const onIntro = () => playFront(0);
    const onDone = () => {
      playFront(0.45); // nothing to do unless the opening was skipped before the intro began
      void playScenes();
    };

    if (root.dataset.lk === "closed") {
      window.addEventListener(INTRO_EVENT, onIntro, { once: true });
      window.addEventListener(DONE_EVENT, onDone, { once: true });
    } else {
      load.then(
        () => {
          playFront(0);
          void playScenes();
        },
        () => !cancelled && root.removeAttribute("data-lkm"),
      );
    }

    const onVis = () => {
      root.classList.toggle("lkp-hidden", document.hidden);
      if (document.hidden) pauseBell();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.removeEventListener(INTRO_EVENT, onIntro);
      window.removeEventListener(DONE_EVENT, onDone);
      document.removeEventListener("visibilitychange", onVis);
      stops.forEach((f) => f());
    };
  }, []);

  return BELL_SRC ? <BellButton /> : null;
}

type GSAP = typeof import("gsap").gsap;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;
type Lib = { gsap: GSAP; ScrollTrigger: ST };
/** at: when the animated intro began (null when the front was shown plain). names: the intro writes the names. */
type Front = { at: number | null; names: boolean };

// Seconds from the start of the intro until the pieces below the names may follow.
const INTRO = 1.5;

const onScreen = (el: Element) => el.getBoundingClientRect().top < window.innerHeight * 0.95;

// ---- 1. the card front: the roof comes down, the struts swing out, the pillars rise, and the words come with them.
// Never transform .lkp-top, .lkp-card or the lamp: the opening's lamp is flying to that box while this runs.
function intro(gsap: GSAP, root: HTMLElement, from: number): boolean {
  const r = (root.querySelector(".lkp-card")?.clientWidth ?? 390) / 756; // one reference-card pixel
  const names = root.querySelector(".lkp-names");
  const withNames = !!names && onScreen(names);
  const tl = gsap
    .timeline({ defaults: { ease: "power3.out" } })
    .fromTo(".lkp-roof", { autoAlpha: 0, y: -90 * r }, { autoAlpha: 1, y: 0, duration: 0.7 }, 0)
    .fromTo(".lkp-pillar", { autoAlpha: 0, y: 60 * r, clipPath: "inset(100% 0 0 0)" }, { autoAlpha: 1, y: 0, clipPath: "inset(0% 0 0 0)", duration: 0.8, ease: "power2.out" }, 0.1)
    .fromTo(".lkp-beam", { autoAlpha: 0, scaleX: 0.2 }, { autoAlpha: 1, scaleX: 1, duration: 0.5 }, 0.25)
    // each strut turns on its foot, against its pillar
    .fromTo(".lkp-bracket", { autoAlpha: 0, rotate: (i) => (i ? 1 : -1) * 62 }, { autoAlpha: 1, rotate: 0, duration: 0.65, ease: "back.out(1.4)" }, 0.35)
    .fromTo(".lkp-strand", { autoAlpha: 0, y: -80 * r, scaleY: 0.35 }, { autoAlpha: 1, y: 0, scaleY: 1, duration: 0.9, ease: "elastic.out(1, 0.6)", stagger: 0.08 }, 0.45)
    .fromTo(".lkp-hang", { autoAlpha: 0, rotate: (i) => (i ? -1 : 1) * 24 }, { autoAlpha: 1, rotate: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" }, 0.45)
    .fromTo(".lkp-lotus", { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "back.out(1.8)" }, 0.25)
    .fromTo(".lkp-shubh", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 0.25)
    .fromTo(".lkp-in", { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.55 }, 0.4)
    .add(() => root.classList.add("lkp-settled", "lkp-shine"), 1.8);
  if (withNames) writeNames(gsap, tl, 0.7, 0.65, 0.25);
  if (from) tl.time(from);
  return withNames;
}

// The names write in, left to right; the wipe leaves room for the swashes and matras. Then the curls draw out.
function writeNames(gsap: GSAP, tl: ReturnType<GSAP["timeline"]>, at: number, duration: number, stagger: number) {
  gsap.set(".lkp-flourish path", { strokeDasharray: 1, strokeDashoffset: 1 });
  tl.fromTo(".lkp-nm", { clipPath: "inset(-20% 100% -20% 0%)" }, { clipPath: "inset(-20% -12% -20% -12%)", duration, ease: "power2.inOut", stagger }, at)
    // once written, no clip at all: the card ends like the static one (clearing it would bring back the start clip)
    .set(".lkp-nm", { clipPath: "none" }, at + stagger + duration)
    .fromTo(".lkp-amp", { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }, at + stagger)
    .to(".lkp-flourish path", { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, at + stagger * 2);
}

// ---- 2. scroll scenes, once the opening is gone
function scenes(gsap: GSAP, ScrollTrigger: ST, root: HTMLElement, front: Front, stops: (() => void)[]) {
  const $$ = (s: string) => gsap.utils.toArray<HTMLElement>(s, root);
  const one = (s: string) => root.querySelector<HTMLElement>(s);
  // pieces already on screen wait for what is left of the intro
  const left = front.at === null ? 0 : Math.max(0, INTRO - (performance.now() - front.at) / 1000);
  const waitFor = (el: Element, extra: number) => (onScreen(el) ? left + extra : 0);

  // Loops (flames, bells, garlands, shimmer) are CSS and run only while their block is on screen.
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("lkp-live", e.isIntersecting)), { rootMargin: "60px 0px" });
  $$(".lkp-top, .lkp-shubh, .lkp-diyos").forEach((el) => io.observe(el));
  stops.push(() => io.disconnect());

  // Names below the first screen are written when they are scrolled to. A plain front already shows them.
  const names = one(".lkp-names");
  if (names && !front.names && front.at !== null) {
    writeNames(gsap, gsap.timeline({ scrollTrigger: { trigger: names, start: "top 82%", once: true } }), 0, 1.1, 0.55);
  }

  // Parents, date, venue, families: one by one.
  const lines = $$(".lkp-st");
  if (lines.length) {
    gsap.fromTo(
      lines,
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.14, delay: waitFor(lines[0], 0.2), scrollTrigger: { trigger: lines[0], start: "top 90%", once: true } },
    );
  }

  // The bottom of the card: corner plates and studs turn a quarter and settle, the diyos light from the centre out.
  const sill = one(".lkp-sill");
  if (sill) {
    const wait = waitFor(sill, 0.2);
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
