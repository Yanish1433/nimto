import Link from "next/link";
import Backdrop from "./Backdrop";
import type { LandingCopy } from "@/lib/landing-copy";

/** Says what Nimto is, in one screen: the sentence, four facts, the free start. No motion: this is the part people read. */
export default function Offer({ t, sampleUrl }: { t: LandingCopy["offer"]; sampleUrl: string }) {
  const at = t.sub.indexOf(t.accent);
  const before = at >= 0 ? t.sub.slice(0, at) : t.sub;
  const after = at >= 0 ? t.sub.slice(at + t.accent.length) : "";
  return (
    <section className="of has-bgx" aria-labelledby="offer-title">
      <Backdrop tone="offer" />
      <div className="nm-wrap">
        <p className="mk-label">{t.eyebrow}</p>
        <div className="of__head" data-rv="0">
          <h2 id="offer-title" className="mk-h2">
            {t.title}
          </h2>
          <div className="of__side">
            <p className="of__sub">
              {before}
              {at >= 0 && <em className="mk-accent">{t.accent}</em>}
              {after}
            </p>
            <div className="of__actions">
              <Link href="/login" className="nm-btn mk-btn mk-btn--sindoor">
                {t.cta}
              </Link>
              <a href={sampleUrl} className="mk-textlink">
                {t.sample} →
              </a>
            </div>
            <p className="of__free">{t.free}</p>
          </div>
        </div>
        <ul className="of__facts">
          {t.facts.map((f, i) => (
            <li key={f.k} className="of__fact" data-rv={i}>
              <span className="of__n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3>{f.k}</h3>
              <p>{f.v}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
