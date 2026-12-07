"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";

const links = [
  { href: "/templates", label: "Templates" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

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
    <header className="mk-nav">
      <div className="nm-wrap mk-nav__row">
        <a className="mk-skip" href="#top">
          Skip to content
        </a>
        <Link href="/" className="mk-nav__logo nm-focus" aria-label="Nimto home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="mk-nav__links">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="mk-nav__link nm-focus" aria-current={pathname === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="mk-nav__link nm-focus">
            Sign in
          </Link>
        </nav>
        <Link href="/login" className="nm-btn nm-btn--primary mk-nav__cta">
          Make your nimto
        </Link>
        <button
          type="button"
          className="nm-btn nm-btn--secondary mk-nav__toggle"
          aria-expanded={open}
          aria-controls="mk-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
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
            Sign in
          </Link>
          <Link href="/login" className="nm-btn nm-btn--primary mk-menu__cta">
            Make your nimto
          </Link>
        </nav>
      </div>
    </header>
  );
}
