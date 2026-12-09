import Link from "next/link";
import Backdrop from "./Backdrop";
import type { LandingCopy } from "@/lib/landing-copy";

// Free against Premium. No prices and no numbers that are not real: Premium says what it will add, and that it is not open yet.
export default function Plans({ t }: { t: LandingCopy["plans"] }) {
  return (
    <section className="pl has-bgx" aria-labelledby="plans-title">
      <Backdrop tone="plans" />
      <div className="nm-wrap">
        <h2 id="plans-title" className="mk-h2">
          {t.title}
        </h2>
        <div className="pl__grid">
          <article className="pl__card pl__card--free" data-rv="0">
            <p className="pl__tag">{t.free.tag}</p>
            <h3>{t.free.h}</h3>
            <ul>
              {t.free.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            <Link href="/login" className="nm-btn mk-btn mk-btn--sindoor">
              {t.cta}
            </Link>
          </article>
          <article className="pl__card pl__card--soon" data-rv="1">
            <p className="pl__tag">{t.premium.tag}</p>
            <h3>{t.premium.h}</h3>
            <ul>
              {t.premium.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
