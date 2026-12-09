"use client";

import { useEffect, useRef } from "react";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import { useLang } from "./LangProvider";

// The centre शुभ विवाह card in public/marketing/paper-cards.*, as fractions of the 1344 x 756 photo.
const IMG = { w: 1344, h: 756 };
const CARD = { l: 0.4836, t: 0.373, w: 0.1548, h: 0.386 };

/**
 * Paper to phone. A pinned scroll (120% of a screen on wide screens, 90% on phones): the photo of paper cards darkens, the centre card
 * lifts out of it and turns into the phone screen. Reduced motion gets the plain version: the
 * photo, then the phone, stacked and still.
 */
export default function PaperToPhone() {
  const { t } = useLang();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const shot = useRef<HTMLDivElement>(null);
  const cap = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = section.current;
    if (!root) return;
    let ctx: { revert: () => void } | null = null;
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add({ narrow: "(max-width: 899px)", ok: "(prefers-reduced-motion: no-preference)" }, (c) => {
        if (!c.conditions?.ok) return;
        const narrow = !!c.conditions.narrow;
        const st = stage.current!;
        root.classList.add("is-pinned");
        const geo = () => {
          const sw = st.clientWidth;
          const sh = st.clientHeight;
          const k = Math.max(sw / IMG.w, sh / IMG.h);
          const bw = IMG.w * k;
          const bh = IMG.h * k;
          const bl = (sw - bw) / 2;
          const bt = (sh - bh) / 2;
          const ph = narrow ? Math.min(sh * 0.72, 620) : Math.min(sh * 0.78, 720);
          const pw = (ph * 390) / 844;
          return {
            bw, bh, bl, bt,
            from: { left: bl + CARD.l * bw, top: bt + CARD.t * bh, width: CARD.w * bw, height: CARD.h * bh },
            to: { left: (sw - pw) / 2, top: (sh - ph) / 2, width: pw, height: ph },
          };
        };
        const g0 = geo();
        gsap.set(box.current, { left: g0.bl, top: g0.bt, width: g0.bw, height: g0.bh });
        gsap.set(card.current, {
          ...g0.from,
          backgroundSize: `${100 / CARD.w}% ${100 / CARD.h}%`,
          backgroundPosition: `${(CARD.l / (1 - CARD.w)) * 100}% ${(CARD.t / (1 - CARD.h)) * 100}%`,
        });
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: st, start: "top top", end: narrow ? "+=90%" : "+=120%", pin: true, anticipatePin: 1, scrub: 0.6, invalidateOnRefresh: true },
        });
        tl.to(shade.current, { opacity: 0.82, duration: 0.3 }, 0)
          .to(card.current, { scale: 1.05, boxShadow: "0 30px 60px rgba(0,0,0,.45)", duration: 0.25 }, 0)
          .to(
            card.current,
            {
              scale: 1,
              left: () => geo().to.left,
              top: () => geo().to.top,
              width: () => geo().to.width,
              height: () => geo().to.height,
              borderRadius: "34px",
              boxShadow: "0 0 0 10px #1b1411, 0 0 0 11.5px #4a3a33, 0 40px 90px rgba(0,0,0,.55)",
              duration: 0.5,
            },
            0.3,
          )
          .to(shot.current, { opacity: 1, duration: 0.25 }, 0.6)
          .to(cap.current, { opacity: 1, y: 0, duration: 0.2 }, 0.8)
          .to({}, { duration: 0.1 });
        return () => root.classList.remove("is-pinned");
      });
      ctx = mm;
      document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
    })();
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <section ref={section} id="paper" className="ld-paper" aria-labelledby="paper-title">
      <div className="nm-wrap ld-paper__head">
        <p className="ld-eyebrow ld-eyebrow--light">{t.paper.eyebrow}</p>
        <h2 id="paper-title" className="ld-h2 ld-h2--light">
          {t.paper.title}
        </h2>
        <p className="ld-sub ld-sub--light">{t.paper.sub}</p>
      </div>
      <div ref={stage} className="ld-paper__stage">
        <div ref={box} className="ld-paper__box">
          <picture>
            <source type="image/avif" srcSet="/marketing/paper-cards-800.avif 800w, /marketing/paper-cards.avif 1344w" sizes="100vw" />
            <img
              src="/marketing/paper-cards.webp"
              srcSet="/marketing/paper-cards-800.webp 800w, /marketing/paper-cards.webp 1344w"
              sizes="100vw"
              alt={t.paper.alt}
              width={IMG.w}
              height={IMG.h}
              loading="lazy"
              decoding="async"
            />
          </picture>
        </div>
        <div ref={shade} className="ld-paper__shade" aria-hidden="true" />
        <div ref={card} className="ld-paper__card" aria-hidden="true">
          <div ref={shot} className="ld-paper__shot">
            <Screenshot src="/marketing/chameli-phone" alt="" width={390} height={844} />
          </div>
        </div>
        <p ref={cap} className="ld-paper__cap" aria-hidden="true">
          {t.paper.phone}
        </p>
      </div>
      <div className="ld-paper__still">
        <div className="ld-paper__still-phone">
          <DeviceFrame kind="phone">
            <Screenshot src="/marketing/chameli-phone" alt={t.paper.phone} width={390} height={844} />
          </DeviceFrame>
        </div>
      </div>
    </section>
  );
}
