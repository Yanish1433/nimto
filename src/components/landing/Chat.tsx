"use client";

import Backdrop from "./Backdrop";
import { useEffect, useRef } from "react";
import { sampleFor } from "@/lib/sample-wedding";
import { useLang } from "./LangProvider";

// The pinned section: a family group chat on the left, the sample site on the phone on the right. Each question is
// answered by scrolling the phone to the real answer, which is read from the Chameli sample (nothing is hand-typed twice).
// With reduced motion, and before the script loads, it is a plain stack: question, reply, answer.

const WHO_COLOURS = ["#f2a20c", "#ff8fb4", "#6fd4a0", "#ffb36b"];

function Answer({ i, interactive }: { i: number; interactive: boolean }) {
  const { t } = useLang();
  const { date, venue, city, mapUrl, events } = sampleFor("chameli");
  const label = t.chat.items[i].answer;
  return (
    <div className="ck__ans" data-kind={i}>
      <p className="ck__ans-label">{label}</p>
      {i === 0 && (
        <>
          <p className="ck__ans-big">{date.ad}</p>
          <p className="ck__ans-big ck__ans-big--ne" lang="ne">
            {date.bs}
          </p>
        </>
      )}
      {i === 1 && (
        <>
          <p className="ck__ans-big">{venue}</p>
          <p className="ck__ans-line">{city}</p>
          {interactive ? (
            <a className="ck__ans-btn" href={mapUrl} target="_blank" rel="noreferrer">
              {t.chat.phone.open}
            </a>
          ) : (
            <span className="ck__ans-btn">{t.chat.phone.open}</span>
          )}
        </>
      )}
      {i === 2 && (
        <ul className="ck__ans-list">
          {events.map((e) => (
            <li key={e.id}>
              <b>{e.name}</b>
              <span>{e.dressCode}</span>
            </li>
          ))}
        </ul>
      )}
      {i === 3 && (
        <ul className="ck__ans-list">
          {events.map((e, k) => (
            <li key={e.id} data-hit={k === 0 ? "" : undefined}>
              <b>{e.name}</b>
              <span>{e.time}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Chat() {
  const { t } = useLang();
  const root = useRef<HTMLElement>(null);
  const { couple, date } = sampleFor("chameli");
  const group = t.chat.group === "family" ? `${couple.first.en} & ${couple.second.en} family` : `${couple.first.ne} र ${couple.second.ne} ${t.chat.group}`;
  const members = t.chat.items.map((x) => x.who).join(", ");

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
      mm.add("(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)", () => {
        el.classList.add("is-pinned");
        const q = <T extends Element>(s: string) => gsap.utils.toArray<T>(s, el);
        const exs = q<HTMLElement>(".ck__ex");
        const win = el.querySelector<HTMLElement>(".ck__win")!;
        const track = el.querySelector<HTMLElement>(".ck__track")!;
        const outro = el.querySelector<HTMLElement>(".ck__outro")!;
        gsap.set(q(".ck__q, .ck__r"), { autoAlpha: 0, y: 20 });
        gsap.set(q(".ck__q-text"), { autoAlpha: 0 });
        gsap.set(outro, { autoAlpha: 0, y: 12 });
        gsap.set(track, { yPercent: 0 });
        const tl = gsap.timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.45, invalidateOnRefresh: true },
        });
        exs.forEach((ex, i) => {
          const at = 0.5 + i * 1.15;
          const qb = ex.querySelector(".ck__q")!;
          const dots = ex.querySelector(".ck__dots")!;
          const text = ex.querySelector(".ck__q-text")!;
          const rb = ex.querySelector(".ck__r")!;
          const shift = () => -Math.max(0, ex.offsetTop + ex.offsetHeight - win.clientHeight);
          tl.to(qb, { autoAlpha: 1, y: 0, duration: 0.25 }, at)
            .to(".ck__list", { y: shift, duration: 0.3, ease: "power2.inOut" }, at)
            .to(dots, { autoAlpha: 0, duration: 0.12 }, at + 0.3)
            .to(text, { autoAlpha: 1, duration: 0.15 }, at + 0.32)
            .to(rb, { autoAlpha: 1, y: 0, duration: 0.25 }, at + 0.62)
            .to(".ck__list", { y: shift, duration: 0.3, ease: "power2.inOut" }, at + 0.62)
            .to(track, { yPercent: -20 * (i + 1), duration: 0.5, ease: "power3.inOut" }, at + 0.7);
        });
        tl.to(outro, { autoAlpha: 1, y: 0, duration: 0.4 }, 0.5 + exs.length * 1.15);
        tl.to({}, { duration: 0.5 });
        return () => el.classList.remove("is-pinned");
      });
      // Phones and short screens: no pin. Each exchange plays as a scrubbed mini timeline while it scrolls in.
      mm.add({ flow: "(max-width: 899px), (max-height: 599px)", ok: "(prefers-reduced-motion: no-preference)" }, (c) => {
        if (!c.conditions?.flow || !c.conditions.ok) return;
        el.classList.add("is-scrub");
        gsap.utils.toArray<HTMLElement>(".ck__ex", el).forEach((ex) => {
          const pick = (s: string) => ex.querySelector(s)!;
          const tl = gsap.timeline({
            defaults: { ease: "power2.out" },
            scrollTrigger: { trigger: ex, start: "top 85%", end: "top 40%", scrub: 0.5, invalidateOnRefresh: true },
          });
          gsap.set(pick(".ck__q"), { autoAlpha: 0, x: -28 });
          gsap.set(pick(".ck__q-text"), { autoAlpha: 0 });
          gsap.set(pick(".ck__r"), { autoAlpha: 0, x: 28 });
          gsap.set(pick(".ck__inline"), { autoAlpha: 0, y: 24, scale: 0.94, transformOrigin: "100% 0%" });
          tl.to(pick(".ck__q"), { autoAlpha: 1, x: 0, duration: 0.25 })
            .to(pick(".ck__dots"), { autoAlpha: 0, duration: 0.1 }, 0.3)
            .to(pick(".ck__q-text"), { autoAlpha: 1, duration: 0.15 }, 0.32)
            .to(pick(".ck__r"), { autoAlpha: 1, x: 0, duration: 0.25 }, 0.5)
            .to(pick(".ck__inline"), { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(1.4)" }, 0.72);
        });
        gsap.fromTo(
          ".ck__outro",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, ease: "power2.out", scrollTrigger: { trigger: ".ck__outro", start: "top 92%", end: "top 70%", scrub: 0.5 } },
        );
        return () => el.classList.remove("is-scrub");
      });
      revert = () => mm.revert();
      // The pin geometry depends on fonts and images: measure again when they are in.
      document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
    })();
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={root} className="ck has-bgx" aria-labelledby="chat-title">
      <Backdrop tone="chat" />
      <div className="ck__stage">
        <div className="nm-wrap ck__grid">
          <div className="ck__left">
            <p className="mk-label mk-label--on-dark">{t.chat.eyebrow}</p>
            <h2 id="chat-title" className="mk-h2 mk-h2--on-dark">
              {t.chat.title}
            </h2>
            <p className="ck__sub">{t.chat.sub}</p>
            <div className="ck__chat">
              <div className="ck__bar">
                <span className="ck__avatar" aria-hidden="true">
                  {couple.first.en[0]}
                  {couple.second.en[0]}
                </span>
                <span className="ck__bar-text">
                  <b>{group}</b>
                  <small>{members}</small>
                </span>
              </div>
              <div className="ck__win">
                <ol className="ck__list">
                  {t.chat.items.map((m, i) => (
                    <li key={m.q} className="ck__ex">
                      <div className="ck__q">
                        <span className="ck__who" style={{ color: WHO_COLOURS[i] }}>
                          {m.who}
                        </span>
                        <span className="ck__q-wrap">
                          <span className="ck__dots" aria-hidden="true">
                            <i />
                            <i />
                            <i />
                          </span>
                          <span className="ck__q-text">
                            <span className="ck__q-main">{m.q}</span>
                            <span className="ck__gloss">{m.gloss}</span>
                          </span>
                        </span>
                      </div>
                      <div className="ck__r">
                        <span className="ck__r-text">{t.chat.reply}</span>
                        <span className="ck__r-link">
                          <b>{t.chat.link}</b>
                          <small>
                            {couple.first.en} &amp; {couple.second.en}, {date.ad}
                          </small>
                        </span>
                      </div>
                      <div className="ck__inline">
                        <Answer i={i} interactive />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <p className="ck__outro">{t.chat.outro}</p>
          </div>
          <div className="ck__right" aria-hidden="true">
            <div className="ck__phone">
              <div className="ck__screen">
                <div className="ck__urlbar">{t.chat.link}</div>
                <div className="ck__track">
                  <div className="ck__panel ck__panel--hero">
                    <p lang="ne" className="ck__hero-bless">
                      शुभ विवाह
                    </p>
                    <p lang="ne" className="ck__hero-ne">
                      {couple.first.ne} र {couple.second.ne}
                    </p>
                    <p className="ck__hero-en">
                      {couple.first.en} &amp; {couple.second.en}
                    </p>
                  </div>
                  {t.chat.items.map((_, i) => (
                    <div key={i} className="ck__panel">
                      <Answer i={i} interactive={false} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
