"use client";

import Link from "next/link";
import { useLang } from "@/components/landing/LangProvider";
import { contactLinks } from "@/lib/site";
import Logo from "./Logo";

// A white footer that cannot be missed after the dark finale: brand and contact on the left, two link columns,
// a Kathmandu valley skyline (public/marketing/skyline.svg, used as a mask and painted sindoor to marigold) along
// the bottom, then the night-plum legal bar. Contact rows appear only for the options set in lib/site.ts.
export default function SiteFooter() {
  const { t } = useLang();
  const contacts = contactLinks();
  return (
    <footer className="mk-footer ld-footer ft" aria-label="Nimto">
      <div className="nm-wrap ft__grid">
        <div className="ft__brand">
          <Link href="/" className="ft__logo nm-focus" aria-label="Nimto home">
            <Logo />
          </Link>
          <p className="ft__blurb">{t.footer.blurb}</p>
          <p className="ft__made">
            {t.footer.made} <span aria-hidden="true">♥</span>
          </p>
          <ul className="ft__contact">
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
              </svg>
              {t.footer.place}
            </li>
            {contacts.map((c) => (
              <li key={c.key}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm8 7.2L4.6 7h14.8z" />
                </svg>
                <a href={c.href} className="nm-link" {...(c.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                  {c.key === "email" ? c.detail : c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label={t.footer.product} className="ft__col">
          <h2>{t.footer.product}</h2>
          <Link href="/templates" className="nm-link">
            {t.nav.templates}
          </Link>
          <Link href="/login" className="nm-link">
            {t.footer.start}
          </Link>
          <Link href="/login" className="nm-link">
            {t.nav.signIn}
          </Link>
        </nav>
        <nav aria-label={t.footer.company} className="ft__col">
          <h2>{t.footer.company}</h2>
          <Link href="/about" className="nm-link">
            {t.nav.about}
          </Link>
          <Link href="/contact" className="nm-link">
            {t.nav.contact}
          </Link>
          <Link href="/contact" className="nm-link">
            {t.footer.contactUs}
          </Link>
        </nav>
        <div className="ft__cta">
          <Link href="/login" className="ft__btn nm-focus">
            {t.nav.cta} →
          </Link>
        </div>
      </div>
      <div className="ft__skyline" aria-hidden="true" />
      <p className="ft__legal">
        © {new Date().getFullYear()} {t.footer.legal}
      </p>
    </footer>
  );
}
