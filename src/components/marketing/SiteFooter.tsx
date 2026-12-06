import Link from "next/link";
import Logo from "./Logo";

// The close and the footer, one section: the main action large, then the links.
export default function SiteFooter() {
  return (
    <footer className="mk-footer" aria-labelledby="close-title">
      <div className="mk-footer__garland" aria-hidden="true">
        <picture>
          <source srcSet="/marketing/marigold-garland.avif" type="image/avif" />
          <img src="/marketing/marigold-garland.webp" alt="" width={1200} height={200} loading="lazy" decoding="async" />
        </picture>
      </div>
      <div className="nm-wrap mk-footer__inner">
        <div className="mk-footer__close">
          <h2 id="close-title" className="mk-footer__title">
            Your wedding website, ready to share tonight
          </h2>
          <p className="mk-footer__lead">
            Start with your names and the date. Add the ceremonies, then send one link to everyone.
          </p>
          <Link href="/login" className="nm-btn nm-btn--primary mk-footer__cta">
            Make your nimto
          </Link>
        </div>
        <div className="mk-footer__dir">
          <Link href="/" className="mk-footer__logo nm-focus" aria-label="Nimto home">
            <Logo />
          </Link>
          <nav aria-label="Footer" className="mk-footer__links">
            <Link href="/templates" className="nm-link">
              Templates
            </Link>
            <Link href="/about" className="nm-link">
              About
            </Link>
            <Link href="/contact" className="nm-link">
              Contact
            </Link>
            <Link href="/login" className="nm-link">
              Sign in
            </Link>
          </nav>
          <p className="mk-footer__legal">
            © {new Date().getFullYear()} Nimto. Wedding invitation websites for Nepal.
          </p>
        </div>
      </div>
    </footer>
  );
}
