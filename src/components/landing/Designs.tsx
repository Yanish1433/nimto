"use client";

import Link from "next/link";
import Backdrop from "./Backdrop";
import { useCallback, useEffect, useRef, useState } from "react";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import { dashboardPath } from "@/lib/design-intent";
import { useLang } from "./LangProvider";

type Item = { id: string; name: string; note: string; src: string; url: string };

// Full-bleed sindoor. The three free designs and premium Mangal, Lokta, Mithila and Paubha sit in a centred carousel: one design in the middle, its neighbours
// dimmed on either side. ← → buttons, the arrow keys (while the section is on screen) and a swipe all move it, and
// it wraps around. A side design can be clicked to bring it to the middle. Order follows pickerTemplates.
export default function Designs({ urls }: { urls: [string, string, string, string, string, string, string] }) {
  const { t, lang } = useLang();
  const root = useRef<HTMLElement>(null);
  const [idx, setIdx] = useState(0);
  const items: Item[] = [
    { ...t.designs.items[0], id: "chameli", src: "/marketing/chameli", url: urls[0] },
    { ...t.designs.items[1], id: "gulab", src: "/marketing/gulab", url: urls[1] },
    { ...t.designs.items[2], id: "dabu", src: "/marketing/dabu", url: urls[2] },
    { ...t.designs.items[3], id: "mangal", src: "/marketing/mangal", url: urls[3] },
    { ...t.designs.items[4], id: "lokta", src: "/marketing/lokta", url: urls[4] },
    { ...t.designs.items[5], id: "mithila", src: "/marketing/mithila", url: urls[5] },
    { ...t.designs.items[6], id: "paubha", src: "/marketing/paubha", url: urls[6] },
  ];
  const n = items.length;
  const go = useCallback((d: number) => setIdx((i) => (i + d + n) % n), [n]);

  // Arrow keys work while at least half the section is on screen, unless the visitor is typing somewhere.
  useEffect(() => {
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    const onKey = (e: KeyboardEvent) => {
      if (!visible || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, [go]);

  // Swipe: a mostly sideways drag of 50px or more moves one design.
  const start = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => (start.current = { x: e.clientX, y: e.clientY });
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
  };

  const prev = lang === "ne" ? "अघिल्लो डिजाइन" : "Previous design";
  const next = lang === "ne" ? "अर्को डिजाइन" : "Next design";

  return (
    <section ref={root} className="ds has-bgx" aria-labelledby="designs-title" aria-roledescription="carousel">
      <Backdrop tone="designs" />
      <div className="mk-dhaka" aria-hidden="true" />
      <div className="nm-wrap">
        <p className="mk-label mk-label--on-dark">{t.designs.eyebrow}</p>
        <h2 id="designs-title" className="mk-h2 mk-h2--on-dark">
          {t.designs.title}
        </h2>
        <p className="ds__sub">{t.designs.sub}</p>
      </div>
      <div className="ds__view" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (start.current = null)}>
        <div className="ds__track" style={{ "--i": idx } as React.CSSProperties}>
          {items.map((d, i) => {
            const active = i === idx;
            return (
              <article
                key={d.name}
                className="ds__design"
                data-active={active || undefined}
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${n}: ${d.name}`}
                aria-hidden={!active || undefined}
                onClickCapture={(e) => {
                  if (active) return;
                  e.preventDefault();
                  setIdx(i);
                }}
              >
                <a href={d.url} className="ds__shots nm-focus" aria-label={`${d.name}: ${t.designs.open}`} tabIndex={active ? 0 : -1} draggable={false}>
                  <DeviceFrame kind="laptop" className="ds__laptop">
                    <Screenshot src={`${d.src}-laptop`} alt="" width={1200} height={750} />
                  </DeviceFrame>
                  <DeviceFrame kind="phone" className="ds__phone">
                    <Screenshot src={`${d.src}-phone`} alt="" width={390} height={844} />
                  </DeviceFrame>
                </a>
                <div className="ds__meta">
                  <h3>{d.name}</h3>
                  <p>{d.note}</p>
                  <Link href={dashboardPath(d.id)} prefetch={false} className="nm-btn mk-btn mk-btn--marigold ds__use" tabIndex={active ? 0 : -1}>
                    {t.designs.use}
                  </Link>
                  <a href={d.url} className="mk-textlink mk-textlink--on-dark" tabIndex={active ? 0 : -1}>
                    {t.designs.open} →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <div className="ds__nav">
        <button type="button" className="ds__arrow" onClick={() => go(-1)} aria-label={prev}>
          <span aria-hidden="true">←</span>
        </button>
        <div className="ds__dots" role="group" aria-label={`${idx + 1} / ${n}`}>
          {items.map((d, i) => (
            <button key={d.name} type="button" className="ds__dot" aria-label={d.name} aria-current={i === idx || undefined} onClick={() => setIdx(i)} />
          ))}
        </div>
        <button type="button" className="ds__arrow" onClick={() => go(1)} aria-label={next}>
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {`${idx + 1} / ${n}: ${items[idx].name}`}
      </p>
    </section>
  );
}
