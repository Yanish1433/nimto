import Link from "next/link";
import type { LandingCopy } from "@/lib/landing-copy";

// Night plum with a string of lights along the top.
export default function FinalCta({ t }: { t: LandingCopy["cta"] }) {
  return (
    <section className="ld-final" aria-labelledby="final-title">
      <div className="ld-lights" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ ["--i" as string]: i }} />
        ))}
      </div>
      <div className="nm-wrap ld-final__inner">
        <h2 id="final-title" className="ld-final__title">
          {t.title}
        </h2>
        <p className="ld-final__sub">{t.sub}</p>
        <Link href="/login" className="nm-btn ld-btn ld-btn--marigold">
          {t.button}
        </Link>
        <p className="ld-final__note">{t.note}</p>
      </div>
    </section>
  );
}
