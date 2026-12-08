"use client";

import { useEffect } from "react";

// Builds the temple as the page scrolls, as one scrubbed timeline: the plinth rises, each roof tier pops in with an
// overshoot, the gajur glints, the bells swing, the garlands drop and the prayer flags run out; then the wordmark and
// the call to action settle in. Transforms and opacity only. Wide screens scrub across a sticky screen; narrow ones
// scrub as the stage scrolls into view. Never loaded under reduced motion, so the temple stays whole there.
export default function TempleMotion() {
  useEffect(() => {
    const section = document.querySelector<HTMLElement>("[data-fin]");
    const stage = section?.querySelector<HTMLElement>("[data-temple-stage]");
    const svg = stage?.querySelector<SVGSVGElement>("[data-temple]");
    if (!section || !stage || !svg) return;
    let cancelled = false;
    let revert = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add({ wide: "(min-width: 768px) and (min-height: 560px)", reduce: "(prefers-reduced-motion: reduce)" }, (ctx) => {
        if (ctx.conditions?.reduce) return;
        const wide = !!ctx.conditions?.wide;
        section.classList.toggle("is-sticky", wide);
        const $ = <T extends Element>(s: string) => gsap.utils.toArray<T>(s, svg);
        const base = svg.querySelector(".tm-base");
        const tiers = $("g.tm-tier");
        const gajur = svg.querySelector(".tm-gajur");
        const glint = svg.querySelector(".tm-glint");
        const bells = $("g.tm-bell > .tm-sway");
        const garlands = $("g.tm-garland");
        const flags = $("g.tm-flag");
        const flagStrings = $("g.tm-flags");
        const word = stage.querySelector("[data-word]");
        const cta = stage.querySelector("[data-cta]");
        const lights = stage.querySelector(".fin__lights");
        const O = { transformOrigin: "50% 100%" };

        gsap.set(base, { ...O, scaleY: 0 });
        gsap.set(tiers, { ...O, scale: 0.25, y: 30, autoAlpha: 0 });
        gsap.set(gajur, { ...O, scale: 0, y: 14 });
        gsap.set(glint, { scale: 0, rotate: 0, transformOrigin: "50% 50%" });
        gsap.set(garlands, { transformOrigin: "50% 0%", scaleY: 0, autoAlpha: 0 });
        gsap.set(flagStrings, { autoAlpha: 0 });
        gsap.set(flags, { autoAlpha: 0, scale: 0.2, transformOrigin: "0% 0%" });
        gsap.set(bells, { transformOrigin: "50% 0%" });
        gsap.set(word, { autoAlpha: 0, y: 26 });
        gsap.set(cta, { autoAlpha: 0, y: 18 });
        gsap.set(lights, { autoAlpha: 0 });

        const tl = gsap.timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: wide
            ? { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.7, invalidateOnRefresh: true, onUpdate: (s) => stage.classList.toggle("is-alive", s.progress > 0.78) }
            : { trigger: stage, start: "top 78%", end: "top 8%", scrub: 0.7, invalidateOnRefresh: true, onUpdate: (s) => stage.classList.toggle("is-alive", s.progress > 0.97) },
        });
        tl.to(lights, { autoAlpha: 1, duration: 1 }, 0);
        tl.to(base, { scaleY: 1, duration: 1.5, ease: "power3.out" }, 0);
        tiers.forEach((t, i) => tl.to(t, { scale: 1, y: 0, autoAlpha: 1, duration: 1.1, ease: "back.out(2.2)" }, 1.1 + i * 1.5));
        tl.to(gajur, { scale: 1, y: 0, duration: 0.9, ease: "back.out(2.6)" }, 6.7);
        tl.to(glint, { scale: 1.2, rotate: 90, duration: 0.45 }, 7.5)
          .to(glint, { scale: 0, rotate: 180, duration: 0.5, ease: "power2.in" }, 7.95)
          .to(glint, { scale: 0.8, rotate: 270, duration: 0.35 }, 9.1)
          .to(glint, { scale: 0, rotate: 360, duration: 0.4, ease: "power2.in" }, 9.45);
        garlands.forEach((g, i) => tl.to(g, { scaleY: 1, autoAlpha: 1, duration: 0.9, ease: "back.out(1.5)" }, 7.1 + i * 0.35));
        tl.to(flagStrings, { autoAlpha: 1, duration: 0.2 }, 7.9);
        tl.to(flags, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(2)", stagger: { each: 0.05, from: "start" } }, 8.0);
        tl.to(bells, { keyframes: { rotate: [0, 18, -13, 8, -4, 0] }, duration: 1.8, ease: "none", stagger: 0.05 }, 7.2);
        tl.to(word, { autoAlpha: 1, y: 0, duration: 0.9, ease: "back.out(1.4)" }, 8.6);
        tl.to(cta, { autoAlpha: 1, y: 0, duration: 0.7 }, 9.5);
        tl.to({}, { duration: wide ? 3.2 : 0.4 }, 10.2);
        return () => {
          section.classList.remove("is-sticky");
          stage.classList.remove("is-alive");
        };
      });
      revert = () => mm.revert();
      document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
    })();
    return () => {
      cancelled = true;
      revert();
    };
  }, []);
  return null;
}
