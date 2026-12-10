import Link from "next/link";
import Backdrop from "./Backdrop";
import Screenshot from "@/components/ui/Screenshot";
import type { LandingCopy } from "@/lib/landing-copy";
import { weddingUrl } from "@/lib/site";
import { sampleSlugFor, showcases } from "@/lib/template-showcase";

// Not read from @/templates: that would pull every design's CSS and fonts into the landing page.
const premiumDesigns = showcases.filter((s) => s.premium && s.templateId);

// Free against Premium. Premium shows its designs (from template-showcase), the gallery and that prices come when it
// opens. No prices or numbers that are not real.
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
          <article className="pl__card pl__card--premium" data-rv="1">
            <p className="pl__tag">{t.premium.tag(premiumDesigns.length)}</p>
            <h3>{t.premium.h}</h3>
            <ul className="pl__shots">
              {premiumDesigns.map((s) => {
                const slug = sampleSlugFor(s.templateId);
                const name = t.premium.names[s.key];
                const body = (
                  <>
                    <Screenshot src={s.shot} alt="" width={390} height={844} />
                    <span lang={name ? undefined : "en"}>{name ?? s.name}</span>
                  </>
                );
                return (
                  <li key={s.key}>
                    {slug ? (
                      <a href={weddingUrl(slug)} className="pl__shot">
                        {body}
                      </a>
                    ) : (
                      <div className="pl__shot">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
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
