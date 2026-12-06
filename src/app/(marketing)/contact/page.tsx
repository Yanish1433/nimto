import type { Metadata } from "next";
import Link from "next/link";
import Faq, { type FaqItem } from "@/components/marketing/Faq";
import { contactLinks } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Nimto",
  description: "Ask Nimto about your wedding website by email, WhatsApp, Facebook or Instagram.",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contact Nimto", url: "/contact" },
};

function faqFor(hasLinks: boolean): FaqItem[] {
  return [
    {
      q: "We have not set a date yet. Can we start?",
      a: "Yes. Fill in what you know and change any detail later. Your site is not public: publishing opens soon.",
    },
    {
      q: "Does it cost anything?",
      a: "The free plan costs nothing. Premium designs come later, paid with eSewa or Khalti.",
    },
    {
      q: "Is there a phone number to call?",
      a: hasLinks
        ? "Not yet. Write to us using the options above and we answer there."
        : "Not yet. Our email and WhatsApp will be listed on this page.",
    },
  ];
}

export default function ContactPage() {
  const links = contactLinks();

  return (
    <>
      <section className="mk-page-head" aria-labelledby="contact-title">
        <div className="nm-wrap">
          <h1 id="contact-title" className="mk-page-head__title nm-enter">
            Contact Nimto
          </h1>
          <p className="mk-page-head__lead nm-enter">
            Questions about your wedding website, a design or premium: write to us and we answer in English or Nepali.
          </p>
        </div>
      </section>

      <section className="mk-band mk-surface" aria-labelledby="contact-ways">
        <div className="nm-wrap">
          <h2 id="contact-ways" className="nm-heading__title">
            Ways to reach us
          </h2>
          {links.length > 0 ? (
            <ul className="mk-contact" style={{ marginTop: "var(--nm-s-7)" }}>
              {links.map((l) => (
                <li key={l.key}>
                  <a href={l.href} className="mk-contact__card" rel={l.external ? "noopener noreferrer" : undefined}>
                    <span className="mk-contact__name">{l.label}</span>
                    <span>{l.detail}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="nm-heading__lead">
              Our email and WhatsApp go up here shortly. Until then, <Link href="/login" className="nm-link">sign in</Link>{" "}
              and start your site: the editor saves as you type.
            </p>
          )}
        </div>
      </section>

      <section className="mk-band" aria-labelledby="contact-faq">
        <div className="nm-wrap mk-split mk-split--faq">
          <div className="mk-split__text">
            <h2 id="contact-faq" className="nm-heading__title">
              Before you write
            </h2>
          </div>
          <div className="mk-split__art">
            <Faq items={faqFor(links.length > 0)} />
          </div>
        </div>
      </section>
    </>
  );
}
