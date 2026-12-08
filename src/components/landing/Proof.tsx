import Reveal from "@/components/motion/Reveal";
import type { LandingCopy } from "@/lib/landing-copy";

// An honest strip (no invented reviews or numbers), then Free against Premium with no invented prices.
export default function Proof({ t, sampleUrl }: { t: LandingCopy["proof"]; sampleUrl: string }) {
  return (
    <section className="ld-section ld-proof" aria-labelledby="tiers-title">
      <div className="nm-wrap">
        <ul className="ld-proof__strip">
          {t.items.map((item, i) => (
            <li key={item}>{i === t.items.length - 1 ? <a href={sampleUrl}>{item} →</a> : item}</li>
          ))}
        </ul>
        <h2 id="tiers-title" className="ld-h3">
          {t.tiersTitle}
        </h2>
        <div className="ld-tiers">
          <Reveal className="ld-tier">
            <h3>{t.free.h}</h3>
            <ul>
              {t.free.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={90} className="ld-tier ld-tier--soon">
            <h3>
              {t.premium.h} <span className="ld-badge ld-badge--soon">{t.premium.tag}</span>
            </h3>
            <ul>
              {t.premium.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
