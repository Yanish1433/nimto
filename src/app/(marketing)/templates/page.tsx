import type { Metadata } from "next";
import Link from "next/link";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import { dashboardPath } from "@/lib/design-intent";
import { weddingHost, weddingUrl } from "@/lib/site";
import { sampleSlugFor, showcases } from "@/lib/template-showcase";
import { pickerTemplates } from "@/templates";

// Every design a new site can pick, in the editor's order; premium ones carry a Premium badge.
const free = pickerTemplates
  .map((p) => showcases.find((s) => s.templateId === p.id))
  .filter((s): s is NonNullable<typeof s> => !!s);

export const metadata: Metadata = {
  title: "Wedding website designs: Nimto",
  description:
    "Chameli, Gulab Arch, Dabu and the premium Mangal, Lokta, Mithila and Paubha: Nimto's wedding website designs, with their colours, fonts and a live sample of each.",
  alternates: { canonical: "/templates" },
  openGraph: { title: "Wedding website designs: Nimto", url: "/templates" },
};

export default function TemplatesPage() {
  return (
    <>
      <section className="mk-page-head" aria-labelledby="templates-title">
        <div className="nm-wrap">
          <h1 id="templates-title" className="mk-page-head__title nm-enter">
            Wedding website designs
          </h1>
          <p className="mk-page-head__lead nm-enter">
            Every design holds the same parts: your names, both dates, each ceremony and your story. Dabu, Chameli and
            Gulab Arch are free; Mangal, Lokta, Mithila and Paubha are premium. Chameli is the one a new site starts with.
          </p>
        </div>
      </section>

      {free.map((s, i) => {
        const slug = sampleSlugFor(s.templateId);
        return (
          <section
            key={s.key}
            className={`mk-band${i % 2 === 0 ? " mk-surface" : ""}`}
            aria-labelledby={`tpl-${s.key}`}
          >
            <div className="nm-wrap mk-tpl">
              <div className="mk-tpl__art">
                {s.templateId && (
                  <DeviceFrame kind="laptop" className="mk-tpl__laptop">
                    <Screenshot src={`/marketing/${s.key}-laptop`} alt="" width={1200} height={750} />
                  </DeviceFrame>
                )}
                <DeviceFrame kind="phone" className="mk-tpl__phone">
                  <Screenshot
                    src={s.shot}
                    alt={s.shotAlt}
                    width={390}
                    height={844}
                    className="mk-cover"
                    priority={i === 0}
                  />
                </DeviceFrame>
              </div>
              <div className="mk-tpl__text">
                <div className="mk-tpl__head">
                  <h2 id={`tpl-${s.key}`} className="mk-tpl__name">
                    {s.name}
                  </h2>
                  <span className={`nm-badge${s.premium ? " nm-badge--solid" : ""}`}>
                    {s.premium ? "Premium" : "Free"}
                  </span>
                </div>
                <p className="mk-tpl__sig">{s.signature}</p>
                <dl className="mk-tpl__facts">
                  <div>
                    <dt>Fonts</dt>
                    <dd>{s.fonts.join(", ")}</dd>
                  </div>
                  <div>
                    <dt>Colours</dt>
                    <dd>
                      <ul className="nm-swatches">
                        {s.swatches.map((w) => (
                          <li key={w.hex} className="nm-swatch">
                            <span className="nm-swatch__chip" style={{ background: w.hex }} aria-hidden="true" />
                            {w.name}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
                <div className="mk-tpl__actions">
                  <Link href={dashboardPath(s.templateId)} prefetch={false} className="nm-btn nm-btn--primary">
                    Use this design<span className="sr-only">: {s.name}</span>
                  </Link>
                  {slug && (
                    <a href={weddingUrl(slug)} className="nm-btn nm-btn--secondary">
                      See it live at {weddingHost(slug)}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <section className="mk-band" aria-labelledby="more-title">
        <div className="nm-wrap">
          <div className="mk-prose">
            <h2 id="more-title">More designs coming</h2>
            <p>
              New premium designs are being drawn now, each rebuilt in Nimto’s style with Nepali type and both
              calendars.
            </p>
            <p>
              <Link href="/login" className="nm-btn nm-btn--primary">
                Make your nimto
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
