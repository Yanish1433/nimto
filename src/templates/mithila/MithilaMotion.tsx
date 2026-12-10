"use client";

import { useEffect } from "react";
import { DONE_EVENT, showFront } from "./motion-env";

// The card-front intro and the scroll scenes, with GSAP and ScrollTrigger loaded on demand. Both wait until the
// opening is gone, because no ScrollTrigger may be made while the body is pinned. Start states live in mithila.css
// under [data-mtm], which the inline script only sets when JS runs and motion is allowed: with JS off, or with
// reduced motion, nothing here runs and the whole card is simply there. If GSAP is not there in time, [data-mtm]
// is removed and the card is shown as it is.
export default function MithilaMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-tpl="mithila"]');
    if (!root || !root.hasAttribute("data-mtm")) return;
    let cancelled = false;
    let started = false;
    let lib: Lib | null = null;
    const stops: (() => void)[] = [];

    // Fetched at once, while the sheet is still blank.
    const load = Promise.race([
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("gsap timeout")), 10000)),
    ]).then(([g, s]) => (lib = { gsap: g.gsap, ScrollTrigger: s.ScrollTrigger }));
    load.catch(() => {});

    function play() {
      if (started || cancelled) return;
      started = true;
      showFront(root!, lib, ({ gsap, ScrollTrigger }) => {
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          intro(gsap);
          scenes(gsap, ScrollTrigger, root!, stops);
        }, root!);
        stops.push(() => ctx.revert());
        ScrollTrigger.refresh();
        document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
      });
    }

    if (root.dataset.mt === "closed") window.addEventListener(DONE_EVENT, play, { once: true });
    else load.then(play, () => !cancelled && root.removeAttribute("data-mtm"));

    const onVis = () => root.classList.toggle("mtp-hidden", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.removeEventListener(DONE_EVENT, play);
      document.removeEventListener("visibilitychange", onVis);
      stops.forEach((f) => f());
    };
  }, []);

  return null;
}

type GSAP = typeof import("gsap").gsap;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;
type Lib = { gsap: GSAP; ScrollTrigger: ST };

// ---- 1. the card front comes alive. Every tween starts from the painted resting place, so nothing jumps.
function intro(gsap: GSAP) {
  // the sun's rays go round once, slowly, and settle
  gsap.fromTo(".mtp-art-sun-rays", { rotate: 0 }, { rotate: 360, duration: 3.6, ease: "power2.inOut" });
  // each tail folds a little towards the body, then fans open
  gsap
    .timeline()
    .to(".mtp-art-peacock-tail", { scale: 0.8, rotate: -7, duration: 0.35, ease: "power2.in" })
    .to(".mtp-art-peacock-tail", { scale: 1, rotate: 0, duration: 1.2, ease: "back.out(2.2)" });
  gsap
    .timeline({ delay: 0.2 })
    .to(".mtp-lotus .mtp-turn", { scale: 0.7, duration: 0.3, ease: "power2.in" })
    .to(".mtp-lotus .mtp-turn", { scale: 1, duration: 0.8, ease: "back.out(2)" });
  // two hops for each bird
  gsap
    .timeline({ delay: 0.35 })
    .to(".mtp-bird img", { y: "-24%", duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 })
    .to(".mtp-bird img", { y: "-12%", duration: 0.14, ease: "power2.out", yoyo: true, repeat: 1 });
}

// ---- 2. scroll scenes
function scenes(gsap: GSAP, ScrollTrigger: ST, root: HTMLElement, stops: (() => void)[]) {
  const $$ = (s: string) => gsap.utils.toArray<HTMLElement>(s, root);
  const one = (s: string) => root.querySelector<HTMLElement>(s);

  // Loops (fish, musicians) are CSS and run only while their block is on screen.
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("mtp-live", e.isIntersecting)), { rootMargin: "60px 0px" });
  $$(".mtp-hero, .mtp-procession").forEach((el) => io.observe(el));
  stops.push(() => io.disconnect());

  // The names are written in, left to right; the wipe leaves room for the swashes and matras.
  const names = one(".mtp-names");
  if (names) {
    const nms = $$(".mtp-nm");
    gsap.fromTo(
      nms,
      { clipPath: "inset(-20% 100% -20% 0%)" },
      { clipPath: "inset(-20% -12% -20% -12%)", duration: 0.9, ease: "power2.inOut", stagger: 0.45, scrollTrigger: { trigger: names, start: "top 85%", once: true },
        // once written, no clip at all: the card ends like the static one (clearing it would bring back the start clip)
        onComplete: () => void gsap.set(nms, { clipPath: "none" }) },
    );
  }

  // Parents and the date panel: line by line.
  ScrollTrigger.batch(".mtp-st", {
    start: "top 94%",
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.14, overwrite: true }),
  });

  // Ceremony medallions spin into place.
  $$(".mtp-motif").forEach((el) => {
    gsap.fromTo(el, { autoAlpha: 0, rotate: -220, scale: 0.3 }, { autoAlpha: 1, rotate: 0, scale: 1, duration: 1.1, ease: "back.out(1.5)", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });

  // Vine dividers grow from the left.
  $$(".mtp-vine").forEach((el) => {
    gsap.fromTo(el.firstElementChild, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "power1.inOut", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
  });

  // The palanquin walks in from the left, its step in the bob.
  const foot = one(".mtp-procession");
  if (foot) {
    gsap
      .timeline({ scrollTrigger: { trigger: foot, start: "top 94%", once: true } })
      .fromTo(".mtp-doli", { xPercent: -115, autoAlpha: 1 }, { xPercent: 0, duration: 2.6, ease: "sine.out" }, 0)
      .fromTo(".mtp-bob", { y: 0 }, { y: -4, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 11 }, 0);
  }

  ScrollTrigger.batch(".mtp-rv", {
    start: "top 94%",
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, overwrite: true }),
  });
}
