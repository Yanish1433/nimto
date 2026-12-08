"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/components/motion/reduced-motion";

// The motion code loads only when the finale is about to come into view, and never under reduced motion.
const TempleMotion = dynamic(() => import("./TempleMotion"), { ssr: false });

export default function TempleLazy() {
  const probe = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = probe.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "1200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <span ref={probe} className="fin__probe" aria-hidden="true" />
      {near && <TempleMotion />}
    </>
  );
}
