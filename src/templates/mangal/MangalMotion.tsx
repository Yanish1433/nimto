"use client";

import { useEffect, useState } from "react";
import { DONE_EVENT, onShehnaiChange, pauseShehnai, SHEHNAI_SRC, shehnaiPlaying, toggleShehnai } from "./motion-env";

// The card-front intro and the scroll scenes, with GSAP and ScrollTrigger loaded on demand (same pattern as
// TempleMotion). It starts once the opening is gone (or at once on a second visit). Start states live in mangal.css
// under [data-mgm], which the inline script only sets when JS runs and motion is allowed: with JS off, or with
// reduced motion, nothing here runs and the whole card is simply there. If GSAP cannot load, [data-mgm] is
// removed and the card shows as it is. Only transform, opacity and clip-path are animated (plus the stroke draw).
export default function MangalMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-tpl="mangal"]');
    if (!root || !root.hasAttribute("data-mgm")) return;
    let cancelled = false;
    let revert = () => {};
    const stops: (() => void)[] = [];
    const show = () => root.removeAttribute("data-mgm");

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

    if (root.dataset.mg === "closed") window.addEventListener(DONE_EVENT, start, { once: true });
    else void start();

    const onVis = () => {
      root.classList.toggle("mg-hidden", document.hidden);
      if (document.hidden) pauseShehnai();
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

  return SHEHNAI_SRC ? <ShehnaiButton /> : null;
}

type GSAP = typeof import("gsap").gsap;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;

function build(gsap: GSAP, ScrollTrigger: ST, root: HTMLElement, stops: (() => void)[]) {
  const $$ = (s: string) => gsap.utils.toArray<HTMLElement>(s, root);
  const one = (s: string) => root.querySelector<HTMLElement>(s);
  const u = (one(".mg")?.clientWidth ?? 390) / 100; // one cqw in px
  const on = (trigger: Element | string | null, start: string, fill: (tl: gsap.core.Timeline) => void) => {
    if (!trigger) return;
    fill(gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger, start, once: true } }));
  };

  // Loops (bell swing, flames, shimmer, petals) are CSS and run only while their block is on screen.
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("mg-live", e.isIntersecting)), { rootMargin: "80px 0px" });
  $$(".mg-top, .mg-shubh, .mg-end").forEach((el) => io.observe(el));
  stops.push(() => io.disconnect());

  // ---- 1. the card front
  const arch = $$(".mg-arch path");
  gsap.set(arch, { strokeDasharray: 1, strokeDashoffset: 1 });
  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  intro
    .to(arch, { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut", stagger: 0.18 }, 0)
    .fromTo(".mg-glow", { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 1.6 }, 0.3)
    .fromTo(".mg-ganesh", { autoAlpha: 0, y: 6 * u, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.5 }, 0.3)
    .fromTo(".mg-bell", { autoAlpha: 0, y: -14 * u }, { autoAlpha: 1, y: 0, duration: 1.3, ease: "elastic.out(1, 0.55)", stagger: 0.14 }, 0.8)
    .fromTo(".mg-peacock", { autoAlpha: 0, x: (i) => (i ? 1 : -1) * 12 * u }, { autoAlpha: 1, x: 0, duration: 1.5, ease: "power2.out" }, 0.9)
    .fromTo(".mg-kalash", { autoAlpha: 0, y: 4 * u }, { autoAlpha: 1, y: 0, duration: 1.1 }, 1.2)
    .fromTo(".mg-mtn", { autoAlpha: 0, y: 3 * u }, { autoAlpha: 0.9, y: 0, duration: 1.2, stagger: 0.1 }, 1.2)
    .fromTo(".mg-stand", { autoAlpha: 0, y: 3 * u }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1 }, 1.3)
    .add(() => root.classList.add("mg-settled"), 2.1)
    .fromTo(".mg-shree", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 1.9)
    .fromTo(".mg-shubh", { autoAlpha: 0, y: 14, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.1 }, 2.2)
    .add(() => root.classList.add("mg-shine"), 3)
    .fromTo(".mg-in", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.18 }, 3)
    .add(() => one(".mg-rule.mg-in")?.classList.add("is-in"), 3.2);
  // a root class (not a tween) opens the frame and the top corners: a CSS transition on opacity
  root.classList.add("mg-framed");

  // ---- 2. scroll scenes
  // Gold rules draw from the centre outwards.
  $$(".mg-rule:not(.mg-in)").forEach((r) =>
    ScrollTrigger.create({ trigger: r, start: "top 92%", once: true, onEnter: () => r.classList.add("is-in") }),
  );

  // The names write in, left to right. The wipe leaves room above and below for the matras and the swashes.
  gsap.set(".mg-nm", { clipPath: "inset(-20% 100% -20% 0)" });
  on(".mg-names", "top 80%", (tl) => {
    tl.to(".mg-nm", { clipPath: "inset(-20% -12% -20% -12%)", duration: 1.2, ease: "power2.inOut", stagger: 0.5 }, 0.1);
    // once written, no clip at all: the card ends exactly like the static one (clearing it would bring back the start clip)
    tl.set(".mg-nm", { clipPath: "none" }, ">");
    // the sprays bloom out from their stem
    tl.fromTo(".mg-spray", { autoAlpha: 0, scale: 0.25 }, { autoAlpha: 1, scale: 1, duration: 1.6, ease: "back.out(1.3)", stagger: 0.25 }, 0.5);
  });

  // The plaque unfolds from its top edge.
  on(".mg-plaque", "top 82%", (tl) => {
    tl.fromTo(".mg-plaque-art", { autoAlpha: 0, scaleY: 0.05, transformOrigin: "50% 0%" }, { autoAlpha: 1, scaleY: 1, duration: 1.1, ease: "power3.inOut" }, 0).fromTo(
      ".mg-plaque p",
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.8 },
      0.7,
    );
  });

  // Date, times, venue.
  const st = $$(".mg-st");
  if (st.length) on(st[0], "top 86%", (tl) => void tl.fromTo(st, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.14 }));

  // Ceremonies open one by one along a gold thread that draws down as you scroll.
  const events = one(".mg-events");
  if (events) {
    const cards = $$(".mg-event");
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: events, start: "top 72%", end: "bottom 78%", scrub: 0.6 } });
    cards.forEach((c, i) => {
      const thr = c.parentElement?.querySelector(".mg-thr");
      if (thr) tl.fromTo(thr, { scaleY: 0 }, { scaleY: 1, duration: 0.35 }, i * 1);
      tl.fromTo(c, { autoAlpha: 0, scaleY: 0.72, scaleX: 0.94, transformOrigin: "50% 0%" }, { autoAlpha: 1, scaleY: 1, scaleX: 1, duration: 0.6, ease: "power2.out" }, i * 1 + 0.3);
    });
  }

  // Photos: the arch frame fades up and the picture drifts slightly inside it.
  const cover = one(".mg-cover");
  if (cover) {
    on(cover, "top 88%", (tl) => void tl.fromTo(cover, { autoAlpha: 0, y: 5 * u, scale: 0.95 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.2 }));
    const img = cover.querySelector("img");
    if (img) {
      gsap.fromTo(img, { yPercent: -6, scale: 1.16 }, { yPercent: 6, scale: 1.16, ease: "none", scrollTrigger: { trigger: cover, start: "top bottom", end: "bottom top", scrub: true } });
    }
  }
  ScrollTrigger.batch(".mg-gallery .tp-cell", {
    start: "top 92%",
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: "power3.out", stagger: 0.12, overwrite: true }),
  });

  // Everything else on the card: a soft rise.
  ScrollTrigger.batch(".mg-rv", {
    start: "top 92%",
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, overwrite: true }),
  });

  // The closing diyos light up, the bottom corners open, a few petals fall (CSS, only while in view).
  const end = one(".mg-end");
  if (end) ScrollTrigger.create({ trigger: end, start: "top 98%", once: true, onEnter: () => void (end.classList.add("mg-lit"), root.classList.add("mg-bottom")) });
}

function ShehnaiButton() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(shehnaiPlaying());
    sync();
    return onShehnaiChange(sync);
  }, []);
  return (
    <button type="button" className="mg-sound" aria-pressed={on} aria-label={on ? "Mute the shehnai" : "Play the shehnai"} onClick={toggleShehnai}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9v6h4l5 4V5L8 9H4z" />
        {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
      </svg>
    </button>
  );
}
