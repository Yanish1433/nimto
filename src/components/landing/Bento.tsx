import Reveal from "@/components/motion/Reveal";
import type { LandingCopy } from "@/lib/landing-copy";
import { sampleWedding } from "@/lib/sample-wedding";

// Four tiles, each with a real piece of the product rather than an icon.
export default function Bento({ t }: { t: LandingCopy["bento"] }) {
  const events = sampleWedding.events;
  return (
    <section className="ld-section ld-bento" aria-labelledby="bento-title">
      <div className="nm-wrap">
        <p className="ld-eyebrow">{t.eyebrow}</p>
        <h2 id="bento-title" className="ld-h2">
          {t.title}
        </h2>
        <div className="ld-bento__grid">
          <Reveal as="article" className="ld-tile ld-tile--events">
            <div className="ld-tile__ui" aria-hidden="true">
              {events.map((e, i) => (
                <div key={e.id} className="ld-event" style={{ ["--c" as string]: ["#f2a20c", "#b3122e", "#0f6b3f"][i] }}>
                  <span className="ld-event__dot" />
                  <span className="ld-event__name">{e.name}</span>
                  <span className="ld-event__time">{e.time.split(",")[1]?.trim()}</span>
                </div>
              ))}
            </div>
            <h3>{t.ceremonies.h}</h3>
            <p>{t.ceremonies.p}</p>
          </Reveal>
          <Reveal as="article" delay={80} className="ld-tile ld-tile--dates">
            <div className="ld-tile__ui ld-dates" aria-hidden="true">
              <span className="ld-date ld-date--bs" lang="ne">
                {t.dates.bs}
              </span>
              <span className="ld-date__swap">⇄</span>
              <span className="ld-date ld-date--ad">{t.dates.ad}</span>
            </div>
            <h3>{t.dates.h}</h3>
            <p>{t.dates.p}</p>
          </Reveal>
          <Reveal as="article" delay={160} className="ld-tile ld-tile--photos">
            <div className="ld-tile__ui ld-gallery" aria-hidden="true">
              <span className="ld-photo ld-photo--a" />
              <span className="ld-photo ld-photo--b" />
              <span className="ld-photo ld-photo--slot">
                <span>+</span>
                {t.photos.slot}
              </span>
            </div>
            <h3>{t.photos.h}</h3>
            <p>{t.photos.p}</p>
          </Reveal>
          <Reveal as="article" delay={240} className="ld-tile ld-tile--share">
            <div className="ld-tile__ui" aria-hidden="true">
              <div className="ld-bubble">
                <span className="ld-bubble__text">{t.share.bubble}</span>
                <span className="ld-bubble__link">ram-sita.nimto.app</span>
                <span className="ld-bubble__meta">{t.share.read} ✓✓</span>
              </div>
            </div>
            <h3>{t.share.h}</h3>
            <p>{t.share.p}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
