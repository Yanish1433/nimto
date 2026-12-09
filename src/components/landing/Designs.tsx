"use client";

import Backdrop from "./Backdrop";
import { useEffect, useRef } from "react";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import { useLang } from "./LangProvider";

type Item = { name: string; note: string; src: string; url: string };

// Full-bleed sindoor. The real designs sit in a wide row that drifts sideways as the section scrolls past; on
// narrow screens and without motion it is a plain snap row. Shows the three free designs, in the order of pickerTemplates.
export default function Designs({ urls }: { urls: [string, string, string] }) {
  const { t } = useLang();
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const items: Item[] = [
    { ...t.designs.items[0], src: "/marketing/chameli", url: urls[0] },
    { ...t.designs.items[1], src: "/marketing/gulab", url: urls[1] },
    { ...t.designs.items[2], src: "/marketing/dabu", url: urls[2] },
  ];

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let cancelled = false;
    let revert = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
        const tr = track.current!;
        const dist = () => Math.max(0, tr.scrollWidth - tr.parentElement!.clientWidth);
        gsap.fromTo(tr, { x: 0 }, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 35%", scrub: 0.6, invalidateOnRefresh: true } });
      });
      // Narrow screens: the designs stack. Each card rises and turns flat as it enters, its phone drifts gently.
      // No scroll-jacking: nothing here moves the page, and nothing leaves the row's box sideways (the section clips).
      mm.add("(max-width: 899px) and (prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray<HTMLElement>(".ds__design", el);
        cards.forEach((card, i) => {
          gsap.from(card, {
            autoAlpha: 0,
            y: 56,
            rotateY: 18,
            transformPerspective: 900,
            transformOrigin: "0% 50%",
            duration: 0.9,
            ease: "power3.out",
            delay: (i % 2) * 0.08,
            scrollTrigger: { trigger: card, start: "top 88%", once: true },
          });
          const phone = card.querySelector(".ds__phone");
          if (phone) {
            gsap.fromTo(
              phone,
              { yPercent: 7 },
              { yPercent: -7, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: 0.5 } },
            );
          }
        });
      });
      revert = () => mm.revert();
    })();
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={root} className="ds has-bgx" aria-labelledby="designs-title">
      <Backdrop tone="designs" />
      <div className="mk-dhaka" aria-hidden="true" />
      <div className="nm-wrap">
        <p className="mk-label mk-label--on-dark">{t.designs.eyebrow}</p>
        <h2 id="designs-title" className="mk-h2 mk-h2--on-dark">
          {t.designs.title}
        </h2>
        <p className="ds__sub">{t.designs.sub}</p>
      </div>
      <div className="ds__view">
        <div ref={track} className="ds__track">
          {items.map((d) => (
            <article key={d.name} className="ds__design">
              <a href={d.url} className="ds__shots nm-focus" aria-label={`${d.name}: ${t.designs.open}`}>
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
                <a href={d.url} className="mk-textlink mk-textlink--on-dark">
                  {t.designs.open} →
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
