"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type CSSProperties, type ElementType } from "react";
import { prefersReducedMotion } from "./reduced-motion";
import "./motion.css";

type RevealProps<T extends ElementType> = {
  as?: T;
  /** Delay in ms once the element is on screen, for a short sequence. */
  delay?: number;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/**
 * Fades its content up once, the first time it scrolls into view.
 * Without script, under reduced motion, or already on screen at load, it shows at once.
 */
export default function Reveal<T extends ElementType = "div">({ as, delay = 0, style, ...rest }: RevealProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    // Only hide what is still below the fold, so nothing on screen blinks out at load.
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = "armed";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.reveal = "shown";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <Tag ref={ref} style={{ ...(style as CSSProperties), "--reveal-delay": `${delay}ms` } as CSSProperties} {...rest} />;
}
