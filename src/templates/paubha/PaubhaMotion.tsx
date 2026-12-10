"use client";

import { useEffect } from "react";
import { DONE_EVENT, showFront } from "./motion-env";

// The scroll scenes and the pointer parallax, with GSAP and ScrollTrigger loaded on demand. Both wait until the
// opening is gone, because no ScrollTrigger may be made while the body is pinned. Start states live in paubha.css
// under [data-pbm], which the inline script only sets when JS runs and motion is allowed: with JS off, or with
// reduced motion, nothing here runs and the whole card is simply there. If GSAP is not there in time, [data-pbm]
// is removed and the card is shown as it is.
export default function PaubhaMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-tpl="paubha"]');
    if (!root || !root.hasAttribute("data-pbm")) return;
    let cancelled = false;
    let started = false;
    let lib: Lib | null = null;
    const stops: (() => void)[] = [];

    // Fetched at once, while the scroll is still rolled up.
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
        const ctx = gsap.context(() => scenes(gsap, root!), root!);
        stops.push(() => ctx.revert());
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) stops.push(parallax(gsap, root!));
        ScrollTrigger.refresh();
        document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
      });
    }

    if (root.dataset.pb === "closed") window.addEventListener(DONE_EVENT, play, { once: true });
    else load.then(play, () => !cancelled && root.removeAttribute("data-pbm"));

    return () => {
      cancelled = true;
      window.removeEventListener(DONE_EVENT, play);
      stops.forEach((f) => f());
    };
  }, []);

  return null;
}

type GSAP = typeof import("gsap").gsap;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;
type Lib = { gsap: GSAP; ScrollTrigger: ST };

// ---- scroll scenes
function scenes(gsap: GSAP, root: HTMLElement) {
  const $$ = (s: string) => gsap.utils.toArray<HTMLElement>(s, root);

  // Over the whole page the mandala turns one way and the flames the other; the clouds drift apart.
  const page = { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.6 };
  gsap.to($$(".pbh-mandala .pbh-spin"), { rotation: 60, ease: "none", scrollTrigger: page });
  gsap.to($$(".pbh-flame .pbh-spin"), { rotation: -60, ease: "none", scrollTrigger: page });
  const drift = { trigger: root.querySelector(".pbh-paint"), start: "top top", end: "bottom top", scrub: 0.6 };
  gsap.to($$(".pbh-cloud-l .pbh-spin"), { x: -22, ease: "none", scrollTrigger: drift });
  gsap.to($$(".pbh-cloud-r .pbh-spin"), { x: 22, ease: "none", scrollTrigger: drift });

  // The names are written in, left to right; the negative insets leave room for swashes and matras.
  const names = root.querySelector<HTMLElement>(".pbh-names");
  if (names) {
    const written = $$(".pbh-nm, .pbh-amp");
    gsap.fromTo(
      written,
      { clipPath: "inset(-0.4em 100% -0.4em -0.4em)" },
      { clipPath: "inset(-0.4em -0.4em -0.4em -0.4em)", duration: 0.8, ease: "power2.inOut", stagger: 0.35, scrollTrigger: { trigger: names, start: "top 92%", once: true },
        // once written, no clip at all: the card ends like the static one (clearing it would bring back the start clip)
        onComplete: () => void gsap.set(written, { clipPath: "none" }) },
    );
  }

  // Each panel further down unrolls from its top. The inline end value overrides the hidden start in the CSS.
  $$(".pbh-sec").forEach((el) => {
    gsap.fromTo(el, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(-1% -1% -1% -1%)", duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
  });

  // The lotus dividers grow from the centre.
  $$(".pbh-divider img").forEach((el) => {
    gsap.fromTo(el, { autoAlpha: 0, scaleX: 0.2 }, { autoAlpha: 1, scaleX: 1, duration: 1, ease: "power2.out", scrollTrigger: { trigger: el.parentElement, start: "top 95%", once: true } });
  });
}

// ---- a mouse or trackpad: the painting's layers shift with the pointer, each by its own depth, and the whole
// panel tilts a little. Everything eases back when the pointer leaves.
const TILT = 3;

function parallax(gsap: GSAP, root: HTMLElement): () => void {
  const paint = root.querySelector<HTMLElement>(".pbh-paint");
  const tilt = paint?.querySelector<HTMLElement>(".pbh-tilt");
  if (!paint || !tilt) return () => {};
  const ease = { duration: 0.6, ease: "power3.out" };
  const layers = Array.from(paint.querySelectorAll<HTMLElement>(".pbh-px")).map((el) => ({
    el,
    depth: Number(el.dataset.depth),
    x: gsap.quickTo(el, "x", ease),
    y: gsap.quickTo(el, "y", ease),
  }));
  const rx = gsap.quickTo(tilt, "rotationX", ease);
  const ry = gsap.quickTo(tilt, "rotationY", ease);
  // px, py: the pointer from the middle of the panel, -1 to 1.
  const aim = (px: number, py: number) => {
    layers.forEach((l) => {
      l.x(px * l.depth);
      l.y(py * l.depth);
    });
    rx(-py * TILT);
    ry(px * TILT);
  };
  const clamp = gsap.utils.clamp(-1, 1);
  const move = (e: PointerEvent) => {
    const r = paint.getBoundingClientRect();
    aim(clamp(((e.clientX - r.left) / r.width) * 2 - 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const rest = () => aim(0, 0);
  paint.addEventListener("pointermove", move);
  paint.addEventListener("pointerleave", rest);
  return () => {
    paint.removeEventListener("pointermove", move);
    paint.removeEventListener("pointerleave", rest);
    const all = [tilt, ...layers.map((l) => l.el)];
    gsap.killTweensOf(all);
    gsap.set(all, { clearProps: "transform" });
  };
}
