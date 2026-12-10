"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/components/motion/reduced-motion";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import { useLang } from "./LangProvider";

type Stop = "names" | "date" | "events" | "where";

/**
 * The first screen. The mandap photo fills it; the headline sits over the sky on the left, and a phone stands in
 * front of the mandap's left curtain. The phone shows a still of the sample site first and the live sample (an
 * iframe, so the template gets a real phone-sized viewport) once the browser is idle. The live sample tours itself:
 * names, date, ceremonies, the venue.
 * The phone starts small so the mandap shows; a click or tap grows it, and another shrinks it.
 */
export default function PhoneHero({ embedSrc, sampleUrl }: { embedSrc: string; sampleUrl: string }) {
  const { t, lang } = useLang();
  const root = useRef<HTMLElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [live, setLive] = useState(false);
  const [stop, setStop] = useState<Stop>("names");
  // The language the sample document last finished loading in; the still photo shows until it matches.
  const [loadedLang, setLoadedLang] = useState<string>();
  const loaded = loadedLang === lang;
  const [small, setSmall] = useState(true);
  const toggle = () => setSmall((s) => !s);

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

  // Touch screens have no pointer to follow: the phone tilts flat and grows to full size as the hero scrolls out, and
  // the headline drifts up a little. Scrubbed, transform only.
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    let cancelled = false;
    let revert = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        el.classList.add("is-scroll-tilt");
        const trigger = { trigger: el, start: "top top", end: "bottom top", scrub: 0.5, invalidateOnRefresh: true };
        gsap.fromTo(
          el,
          { "--rx": "8deg", "--ry": "-10deg", "--sc": 0.96 },
          { "--rx": "0deg", "--ry": "0deg", "--sc": 1, ease: "none", scrollTrigger: trigger },
        );
        gsap.to(".ld-hero__copy", { yPercent: -8, ease: "none", scrollTrigger: trigger });
      }, el);
      revert = () => {
        ctx.revert();
        el.classList.remove("is-scroll-tilt");
      };
    })();
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  // The tour: scroll the sample through four stops (the iframe is 390px wide, scaled to the phone's width). Pauses
  // while hovered. It starts once the sample document has loaded and its fonts are in.
  useEffect(() => {
    const box = inner.current;
    const fr = frame.current;
    if (!live || !loaded || !box || !fr || prefersReducedMotion()) return;
    const win = fr.contentWindow;
    const doc = fr.contentDocument;
    if (!win || !doc) return;
    const screen = box.parentElement as HTMLElement;
    let cancelled = false;
    let tl: { kill: () => void; pause: () => void; play: () => void } | null = null;
    const fit = () => {
      const s = screen.clientWidth / 390;
      box.style.setProperty("--s", String(s));
      fr.style.height = `${screen.clientHeight / s}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(screen);
    const hold = () => tl?.pause();
    const resume = () => tl?.play();
    const ph = phone.current;
    ph?.addEventListener("pointerenter", hold);
    ph?.addEventListener("pointerleave", resume);
    (async () => {
      const [{ gsap }] = await Promise.all([import("gsap"), doc.fonts?.ready]);
      if (cancelled) return;
      doc.documentElement.style.cssText += ";scrollbar-width:none;scroll-behavior:auto";
      const at = (sel: string) => {
        const n = doc.querySelector<HTMLElement>(sel);
        return n ? Math.max(0, n.getBoundingClientRect().top + win.scrollY - 24) : 0;
      };
      const maxY = Math.max(0, doc.documentElement.scrollHeight - fr.clientHeight);
      const ys: [Stop, number][] = [
        ["names", 0],
        ["date", Math.min(at("[data-tour=date]"), maxY)],
        ["events", Math.min(at("[data-tour=events]"), maxY)],
        ["where", Math.min(at("[data-tour=where]"), maxY)],
      ];
      const state = { y: 0 };
      const apply = () => win.scrollTo(0, state.y);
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
  }, [live, loaded]);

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
          <div ref={phone} className="ld-phone" data-size={small ? "small" : "normal"}>
            <div className="ld-phone__body">
              <DeviceFrame kind="phone">
                <Screenshot src="/marketing/mangal-phone" alt={t.hero.phoneAlt} width={390} height={844} priority />
                {live && (
                  <div className="ld-phone__live" aria-hidden="true" inert style={{ opacity: loaded ? 1 : 0 }}>
                    <div ref={inner} className="ld-phone__inner">
                      <iframe ref={frame} src={`${embedSrc}?lang=${lang}`} title="" tabIndex={-1} onLoad={() => setLoadedLang(lang)} />
                    </div>
                  </div>
                )}
              </DeviceFrame>
              {/* Over the device, not around it: an iframe can't sit inside a button. */}
              <button type="button" className="ld-phone__hit nm-focus" aria-label={t.hero.enlarge} aria-pressed={!small} onClick={toggle} />
            </div>
            <div className="ld-phone__caps">
              <p className="ld-stop" key={stop} aria-live="off" data-live={live ? "" : undefined}>
                {t.hero.stops[stop]}
              </p>
              {/* A pointer shortcut only; keyboards and screen readers use the button above. */}
              <p className="ld-hint" aria-hidden="true" onClick={toggle}>
                {small ? t.hero.bigger : t.hero.smaller}
              </p>
            </div>
          </div>
        </div>
      </div>
      <a href="#paper" className="ld-hero__more nm-focus" aria-label={t.paper.eyebrow}>
        <span aria-hidden="true" />
      </a>
    </section>
  );
}
