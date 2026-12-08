"use client";

import { useState } from "react";
import Screenshot from "@/components/ui/Screenshot";
import { useLang } from "./LangProvider";

// A coverflow: hover, focus or click brings a card to the centre. On small screens it is a plain snap row.
// The real designs are being redrawn, so this shows the sample and two "coming" cards.
export default function Designs({ sampleUrl }: { sampleUrl: string }) {
  const { t } = useLang();
  const [active, setActive] = useState(0);
  const cards = [0, 1, 2];
  return (
    <section className="ld-section ld-designs" aria-labelledby="designs-title">
      <div className="nm-wrap">
        <p className="ld-eyebrow">{t.designs.eyebrow}</p>
        <h2 id="designs-title" className="ld-h2">
          {t.designs.title}
        </h2>
        <p className="ld-sub">{t.designs.sub}</p>
      </div>
      <div className="ld-flow" role="list">
        {cards.map((i) => {
          const o = i - active;
          return (
            <div
              key={i}
              role="listitem"
              className="ld-flowcard"
              data-active={o === 0 ? "" : undefined}
              style={{ ["--o" as string]: o }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              {i === 0 ? (
                <a href={sampleUrl} className="ld-flowcard__in nm-focus" tabIndex={o === 0 ? 0 : -1}>
                  <span className="ld-flowcard__shot">
                    <Screenshot src="/marketing/sindoor-phone" alt="" width={390} height={844} />
                  </span>
                  <span className="ld-flowcard__meta">
                    <b>{t.designs.sample}</b>
                    <span className="ld-badge">{t.designs.free}</span>
                  </span>
                  <span className="ld-flowcard__go">{t.designs.open} →</span>
                </a>
              ) : (
                <button type="button" className="ld-flowcard__in ld-flowcard__in--soon nm-focus" onFocus={() => setActive(i)}>
                  <span className="ld-flowcard__shot ld-flowcard__shot--soon" data-v={i} aria-hidden="true" />
                  <span className="ld-flowcard__meta">
                    <b>{t.designs.soon}</b>
                  </span>
                  <span className="ld-flowcard__go">{t.designs.soonP}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
