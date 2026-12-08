"use client";

import { useEffect, useRef } from "react";
import Reveal from "@/components/motion/Reveal";
import { useLang } from "./LangProvider";

// Three steps. A line between them draws as the section scrolls past (stays drawn without motion).
export default function HowItWorks() {
  const { t } = useLang();
  const root = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let kill = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          line.current,
          { scaleY: 0, scaleX: 0 },
          { scaleY: 1, scaleX: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 70%", end: "bottom 60%", scrub: 0.5 } },
        );
      });
      kill = () => mm.revert();
    })();
    return () => {
      cancelled = true;
      kill();
    };
  }, []);

  return (
    <section ref={root} className="ld-section ld-steps" aria-labelledby="steps-title">
      <div className="nm-wrap">
        <p className="ld-eyebrow">{t.steps.eyebrow}</p>
        <h2 id="steps-title" className="ld-h2">
          {t.steps.title}
        </h2>
        <ol className="ld-steps__list">
          <span className="ld-steps__rail" aria-hidden="true">
            <span ref={line} className="ld-steps__line" />
          </span>
          {t.steps.items.map((s, i) => (
            <Reveal as="li" key={s.h} delay={i * 90} className="ld-step">
              <span className="ld-step__n" aria-hidden="true">
                {i + 1}
              </span>
              <div className="ld-step__body">
                <h3>{s.h}</h3>
                <p>{s.p}</p>
                <div className="ld-field" aria-hidden="true">
                  <span className="ld-field__label">{s.field}</span>
                  <span className="ld-field__value">{s.value}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
