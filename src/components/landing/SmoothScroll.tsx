"use client";

import { useEffect, type ReactNode } from "react";
import { prefersReducedMotion } from "@/components/motion/reduced-motion";

type Scroller = { scrollTo: (target: number, options?: { immediate?: boolean }) => void };
// The running Lenis, if any, so other parts of the page scroll through it instead of fighting it.
let active: Scroller | null = null;

/** Back to the top of the page: through Lenis when it runs (else it pulls the page back), else natively. */
export function scrollToTop() {
  if (active) active.scrollTo(0);
  else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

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
      active = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      stop = () => {
        gsap.ticker.remove(tick);
        if (active === lenis) active = null;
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
