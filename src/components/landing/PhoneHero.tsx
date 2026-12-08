"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/components/motion/reduced-motion";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import { useLang } from "./LangProvider";

type Stop = "names" | "date" | "events" | "where";

/**
 * The first screen. The mandap photo fills it; the headline sits over the sky on the left, and a phone stands in
 * front of the mandap's left curtain. The phone shows a still of the sample site first and the live sample once
 * the browser is idle. The live sample tours itself: names, date, ceremonies, the venue.
 */
export default function PhoneHero({ sample, sampleUrl }: { sample: ReactNode; sampleUrl: string }) {
  const { t } = useLang();
  const root = useRef<HTMLElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [stop, setStop] = useState<Stop>("names");

  // Mount the live sample when the browser is idle (or at the first touch or key press).
  useEffect(() => {
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        setLive(true);
      }
    };
    const idle = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 2500 }) : window.setTimeout(go, 1200);
    window.addEventListener("pointerdown", go, { once: true });
    return () => {
      window.cancelIdleCallback?.(idle as number);
      window.removeEventListener("pointerdown", go);
    };
  }, []);

  // Pointer parallax on the photo and tilt on the phone. Mouse only; nothing moves under reduced motion.
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--px", `${(x * -20).toFixed(1)}px`);
        el.style.setProperty("--py", `${(y * -20).toFixed(1)}px`);
        el.style.setProperty("--ry", `${(-6 + x * 8).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
      });
    };
    el.addEventListener("pointermove", onMove);
    return () => {
      el.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The tour: slide the sample up through four stops, scaled to the phone's width. Pauses while hovered.
  useEffect(() => {
    const box = inner.current;
    if (!live || !box || prefersReducedMotion()) return;
    const screen = box.parentElement as HTMLElement;
    let cancelled = false;
    let tl: { kill: () => void; pause: () => void; play: () => void } | null = null;
    const fit = () => box.style.setProperty("--s", String(screen.clientWidth / 390));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(screen);
    const hold = () => tl?.pause();
    const resume = () => tl?.play();
    const ph = phone.current;
    ph?.addEventListener("pointerenter", hold);
    ph?.addEventListener("pointerleave", resume);
    (async () => {
      const { gsap } = await import("gsap");
      if (cancelled) return;
      const at = (sel: string) => {
        const n = box.querySelector<HTMLElement>(sel);
        return n ? Math.max(0, n.offsetTop - 24) : 0;
      };
      const maxY = Math.max(0, box.offsetHeight - screen.clientHeight / (screen.clientWidth / 390));
      const ys: [Stop, number][] = [
        ["names", 0],
        ["date", Math.min(at(".sd-date"), maxY)],
        ["events", Math.min(at("#sd-events"), maxY)],
        ["where", Math.min(at(".sd-info, .sd-section:last-of-type"), maxY)],
      ];
      const state = { y: 0 };
      const apply = () => box.style.setProperty("--y", `${-state.y}px`);
      const loop = gsap.timeline({ repeat: -1, delay: 3.2, onUpdate: apply });
      ys.forEach(([name, y], i) => {
        loop.call(() => setStop(name));
        loop.to(state, { y, duration: i === 0 ? 0.01 : 1.6, ease: "power2.inOut" });
        loop.to({}, { duration: 2.4 });
      });
      loop.call(() => setStop("names"));
      loop.to(state, { y: 0, duration: 1.4, ease: "power2.inOut" });
      tl = loop;
    })();
    return () => {
      cancelled = true;
      tl?.kill();
      ro.disconnect();
      ph?.removeEventListener("pointerenter", hold);
      ph?.removeEventListener("pointerleave", resume);
    };
  }, [live]);

  return (
    <section ref={root} className="ld-hero" aria-labelledby="hero-title">
      <div className="ld-hero__bg" aria-hidden="true">
        <picture>
          <source
            type="image/avif"
            srcSet="/marketing/hero-nepal-768.avif 768w, /marketing/hero-nepal-1280.avif 1280w, /marketing/hero-nepal.avif 1344w"
            sizes="100vw"
          />
          <img
            src="/marketing/hero-nepal-1280.webp"
            srcSet="/marketing/hero-nepal-768.webp 768w, /marketing/hero-nepal-1280.webp 1280w, /marketing/hero-nepal.webp 1344w"
            sizes="100vw"
            alt=""
            width={1344}
            height={756}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </div>
      <div className="ld-hero__scrim" aria-hidden="true" />
      <div className="ld-hero__glow" aria-hidden="true" />

      <div className="nm-wrap ld-hero__grid">
        <div className="ld-hero__copy">
          <h1 id="hero-title" className="ld-hero__title">
            <span className="ld-line">
              <span style={{ ["--i" as string]: 0 }}>{t.hero.l1}</span>
            </span>
            <span className="ld-line">
              <span style={{ ["--i" as string]: 1 }}>{t.hero.l2}</span>
            </span>
          </h1>
          <p lang="ne" className="ld-hero__ne ld-rise" style={{ ["--i" as string]: 2 }}>
            {t.hero.ne}
          </p>
          <p className="ld-hero__lead ld-rise" style={{ ["--i" as string]: 3 }}>
            {t.hero.lead}
          </p>
          <div className="ld-hero__actions ld-rise" style={{ ["--i" as string]: 4 }}>
            <Link href="/login" className="nm-btn ld-btn ld-btn--sindoor">
              {t.hero.cta}
            </Link>
            <a href={sampleUrl} className="nm-btn ld-btn ld-btn--ghost">
              {t.hero.sample}
            </a>
          </div>
          <p className="ld-chip ld-rise" style={{ ["--i" as string]: 5 }}>
            <span className="ld-chip__dot" aria-hidden="true" />
            {t.hero.free}
          </p>
        </div>

        <div className="ld-hero__stage">
          <div ref={phone} className="ld-phone">
            <DeviceFrame kind="phone">
              <Screenshot src="/marketing/sindoor-phone" alt={t.hero.phoneAlt} width={390} height={844} priority />
              {live && (
                <div className="ld-phone__live" aria-hidden="true" inert>
                  <div ref={inner} className="ld-phone__inner">
                    {sample}
                  </div>
                </div>
              )}
            </DeviceFrame>
            <p className="ld-stop" key={stop} aria-live="off" data-live={live ? "" : undefined}>
              {t.hero.stops[stop]}
            </p>
          </div>
        </div>
      </div>
      <a href="#paper" className="ld-hero__more nm-focus" aria-label={t.paper.eyebrow}>
        <span aria-hidden="true" />
      </a>
    </section>
  );
}
