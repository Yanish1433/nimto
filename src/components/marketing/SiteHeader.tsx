"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/components/landing/LangProvider";
import { scrollToTop } from "@/components/landing/SmoothScroll";
import Logo from "./Logo";

export default function SiteHeader() {
  const pathname = usePathname();
  const { t, lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const links = [
    { href: "/templates", label: t.nav.templates },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];

  // Glass bar once the page has moved 40px.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the sheet is open: Escape closes it, the page behind it is inert (no focus, no clicks, hidden from
  // screen readers) and the body does not scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const behind = Array.from(document.querySelectorAll<HTMLElement>(".mk-root > main, .mk-root > footer"));
    behind.forEach((el) => (el.inert = true));
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      behind.forEach((el) => (el.inert = false));
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <header className="mk-nav" data-home={pathname === "/" ? "" : undefined} data-scrolled={scrolled ? "" : undefined}>
      <div className="nm-wrap mk-nav__row">
        <a className="mk-skip" href="#top">
          {t.nav.skip}
        </a>
        <Link
          href="/"
          className="mk-nav__logo nm-focus"
          aria-label="Nimto home"
          onClick={(e) => {
            setOpen(false);
            // Already on the landing page: a link to the same page does not scroll, so take the visitor
            // back to the hero ourselves (and drop any #section from the address).
            if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            e.preventDefault();
            if (window.location.hash) history.replaceState(history.state, "", "/");
            scrollToTop();
          }}
        >
          <Logo />
        </Link>
        <nav aria-label="Main" className="mk-nav__links">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="mk-nav__link nm-focus" aria-current={pathname === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="mk-nav__link nm-focus">
            {t.nav.signIn}
          </Link>
        </nav>
        <button type="button" className="mk-lang nm-focus" lang={lang === "en" ? "ne" : "en"} aria-label={t.nav.langLabel} onClick={() => setLang(lang === "en" ? "ne" : "en")}>
          {t.nav.switchTo}
        </button>
        {/* The dashboard sends a signed-out visitor to sign-in, so one link and one label serve both. */}
        <Link href="/dashboard" prefetch={false} className="nm-btn nm-btn--primary mk-nav__cta" onClick={() => setOpen(false)}>
          <span className="mk-nav__cta-long">{t.nav.cta}</span>
          <span className="mk-nav__cta-short">{t.nav.create}</span>
        </Link>
        <button
          type="button"
          className="nm-btn nm-btn--secondary mk-nav__toggle"
          aria-expanded={open}
          aria-controls="mk-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {/* Icon below 390px, where the word does not fit; the word stays as the accessible name. */}
          <svg className="mk-nav__icon" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={open ? "M5 5l10 10M15 5L5 15" : "M3 5h14M3 10h14M3 15h14"} />
          </svg>
          <span className="mk-nav__word">{open ? t.nav.close : t.nav.menu}</span>
        </button>
      </div>
      <div id="mk-menu" className="mk-menu" hidden={!open} onClick={() => setOpen(false)}>
        <nav aria-label="Main, mobile" className="nm-wrap">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="mk-menu__link nm-focus" aria-current={pathname === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="mk-menu__link nm-focus">
            {t.nav.signIn}
          </Link>
          <Link href="/dashboard" prefetch={false} className="nm-btn nm-btn--primary mk-menu__cta">
            {t.nav.cta}
          </Link>
        </nav>
      </div>
    </header>
  );
}
