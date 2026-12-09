"use client";

import { useEffect, type ReactNode } from "react";
import { prefersReducedMotion } from "@/components/motion/reduced-motion";

/**
 * Lenis smooth scrolling, and the one place ScrollTrigger is told about it. Lenis is for mouse and
 * trackpad only: touch screens keep native scrolling (iOS/Android momentum, pull to refresh) and just tell
 * ScrollTrigger to ignore the address bar resize. Nothing runs when the visitor asked for less motion. Both libraries
 * load on demand.
 */
export default function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    let stop = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      // The address bar showing and hiding resizes the viewport; do not re-measure every pin for it.
      ScrollTrigger.config({ ignoreMobileResize: true });
      if (touch) return;
      const { default: Lenis } = await import("lenis");
      if (cancelled) return;
      const lenis = new Lenis({ lerp: 0.1 });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      stop = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    })();
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  return <>{children}</>;
}
