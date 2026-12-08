"use client";

import Link from "next/link";
import { useLang } from "@/components/landing/LangProvider";
import Logo from "./Logo";

// Night plum, links and the legal line. The big call to action sits above it on the landing page.
export default function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="mk-footer ld-footer" aria-label="Nimto">
      <div className="nm-wrap ld-footer__inner">
        <Link href="/" className="ld-footer__logo nm-focus" aria-label="Nimto home">
          <Logo />
        </Link>
        <nav aria-label="Footer" className="ld-footer__links">
          <Link href="/templates" className="nm-link">
            {t.nav.templates}
          </Link>
          <Link href="/about" className="nm-link">
            {t.nav.about}
          </Link>
          <Link href="/contact" className="nm-link">
            {t.nav.contact}
          </Link>
          <Link href="/login" className="nm-link">
            {t.nav.signIn}
          </Link>
        </nav>
        <p className="ld-footer__legal">
          © {new Date().getFullYear()} {t.footer.legal}
        </p>
      </div>
    </footer>
  );
}
