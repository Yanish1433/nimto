"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/components/motion/reduced-motion";
import { travelMandala } from "./mandala-travel";

// Scroll-linked life for every .bgx on the page: one ScrollTrigger per section drifts its layers by transform
// (data-bgx = travel in vh-percent) and crossfades the two colour meshes with opacity. It also starts the travelling mandala.
// Under reduced motion the layers stay in their final, static state. gsap loads on demand.
export default function BackdropMotion() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let cancelled = false;
    let revert = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      let stopMandala = () => {};
      const ctx = gsap.context(() => {
        stopMandala = travelMandala(gsap);
        gsap.utils.toArray<HTMLElement>(".bgx").forEach((bg) => {
          const host = bg.parentElement;
          if (!host) return;
          const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: host, start: "top bottom", end: "bottom top", scrub: 0.6 } });
          bg.querySelectorAll<HTMLElement>("[data-bgx]").forEach((l) => {
            tl.fromTo(l, { yPercent: -Number(l.dataset.bgx) }, { yPercent: Number(l.dataset.bgx), duration: 1 }, 0);
          });
          const b = bg.querySelector(".bgx__mesh--b");
          const a = bg.querySelector(".bgx__mesh--a");
          if (a && b) {
            tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.2);
            tl.fromTo(a, { opacity: 1 }, { opacity: 0.35, duration: 0.6 }, 0.2);
          }
        });
        // Reveal: heads and cards rise once as their section arrives.
        gsap.utils.toArray<HTMLElement>("[data-rv]").forEach((el) => {
          gsap.from(el, { y: 28, opacity: 0, duration: 0.8, ease: "power3.out", delay: Number(el.dataset.rv) * 0.08, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        });
      });
      document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
      revert = () => {
        stopMandala();
        ctx.revert();
      };
    })();
    return () => {
      cancelled = true;
      revert();
    };
  }, []);
  return null;
}
