import Link from "next/link";
import type { LandingCopy } from "@/lib/landing-copy";
import Temple from "./Temple";
import TempleLazy from "./TempleLazy";

// Above the footer: night plum, a string of lights, the Nimto wordmark and a temple that builds as you scroll.
// The temple is plain SVG in its finished state; TempleMotion (loaded when this is near) rewinds and scrubs it.
const BULBS = Array.from({ length: 27 }, (_, i) => {
  const swag = Math.floor(i / 9);
  const u = (i % 9) / 8;
  return { x: ((swag + u) / 3) * 100, y: 6 + 30 * 4 * u * (1 - u), c: i % 3 };
});

export default function FinalCta({ t }: { t: LandingCopy["cta"] }) {
  return (
    <section className="fin" aria-labelledby="fin-title" data-fin>
      <div className="fin__stage" data-temple-stage>
        <div className="fin__sky" aria-hidden="true">
          <span className="mdl mdl--white">
            <span className="mdl__glow" />
          </span>
        </div>
        <div className="fin__lights" aria-hidden="true">
          {BULBS.map((b, i) => (
            <span key={i} data-c={b.c} style={{ left: `${b.x}%`, top: `${b.y}px`, ["--i" as string]: i }} />
          ))}
        </div>
        <div className="fin__temple">
          <Temple label={t.alt} />
        </div>
        <div className="fin__body">
          <h2 id="fin-title" className="fin__word" data-word>
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <rect x="2" y="7" width="24" height="17" rx="3" fill="#b3122e" />
              <path d="M2.8 8.2 14 17l11.2-8.8" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="14" cy="17" r="3.4" fill="#f2a20c" />
            </svg>
            <span>Nimto</span>
          </h2>
          <div data-cta>
            <p className="fin__title">{t.title}</p>
            <p className="fin__sub">{t.sub}</p>
            <div className="fin__action">
              <Link href="/login" className="nm-btn mk-btn mk-btn--marigold">
                {t.button}
              </Link>
              <span className="fin__note">{t.note}</span>
            </div>
          </div>
        </div>
      </div>
      <TempleLazy />
    </section>
  );
}
