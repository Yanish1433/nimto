"use client";

import Backdrop from "./Backdrop";
import { useEffect, useRef } from "react";
import { useLang } from "./LangProvider";

// Three steps on a rail. The rail draws as the section scrolls past and each number lights when the line reaches it.
// Without motion (or before the script loads) the rail is drawn and every number is lit.
export default function HowItWorks() {
  const { t, lang } = useLang();
  const root = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);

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
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        el.classList.add("is-drawing");
        const steps = gsap.utils.toArray<HTMLElement>(".hw__step", el);
        gsap.set(line.current, { scale: 0 });
        gsap.to(line.current, {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: el.querySelector(".hw__list"),
            start: "top 65%",
            end: "bottom 70%",
            scrub: 0.5,
            onUpdate: (self) => steps.forEach((s, i) => s.toggleAttribute("data-on", self.progress >= (i === 0 ? 0.01 : i / steps.length))),
          },
        });
        return () => el.classList.remove("is-drawing");
      });
      revert = () => mm.revert();
    })();
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={root} className="hw has-bgx" aria-labelledby="steps-title">
      <Backdrop tone="steps" />
      <div className="nm-wrap">
        <p className="mk-label">{t.steps.eyebrow}</p>
        <h2 id="steps-title" className="mk-h2">
          {t.steps.title}
        </h2>
        <ol className="hw__list">
          <span className="hw__rail" aria-hidden="true">
            <span ref={line} className="hw__line" />
          </span>
          {t.steps.items.map((s, i) => (
            <li key={s.h} className="hw__step" data-on="" data-rv={i}>
              <span className="hw__n" aria-hidden="true">
                {lang === "ne" ? "१२३"[i] : i + 1}
              </span>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
              <span className="hw__field" aria-hidden="true">
                <small>{s.field}</small>
                <b>{s.value}</b>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
