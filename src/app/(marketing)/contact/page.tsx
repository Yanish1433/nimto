import type { Metadata } from "next";
import Link from "next/link";
import Faq, { type FaqItem } from "@/components/marketing/Faq";
import { ChannelStamp, PostedEnvelope, WaxSeal } from "@/components/marketing/PostalArt";
import { contactLinks } from "@/lib/site";
import "@/components/marketing/about-contact.css";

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
    <div className="ac-page">
      <section className="ac-head" aria-labelledby="contact-title">
        <div className="nm-wrap ac-grid ac-grid--head">
          <div>
            <h1 id="contact-title" className="ac-head__title nm-enter">
              Contact Nimto
            </h1>
            <p className="ac-head__lead nm-enter">
              Questions about your wedding website, a design or premium: write to us and we answer in English or Nepali.
            </p>
          </div>
          <PostedEnvelope marks={["Nimto"]} airmail />
        </div>
      </section>

      <section className="ac-band" aria-labelledby="contact-ways">
        <div className="nm-wrap">
          <h2 id="contact-ways" className="ac-h2">
            Ways to reach us
          </h2>
          {links.length > 0 ? (
            <ul className="ac-posts">
              {links.map((l) => (
                <li key={l.key}>
                  <a href={l.href} className="ac-post" rel={l.external ? "noopener noreferrer" : undefined}>
                    <span className="ac-post__paper">
                      <span className="ac-post__name">{l.label}</span>
                      <ChannelStamp channel={l.key} />
                      <span className="ac-post__detail">{l.detail}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="ac-blank">
              <ChannelStamp channel="email" />
              <p className="ac-blank__text">
                Our email and WhatsApp go up here shortly. Until then, <Link href="/login" className="nm-link">sign in</Link>{" "}
                and start your site: the editor saves as you type.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="ac-band ac-band--last" aria-labelledby="contact-faq">
        <div className="nm-wrap ac-faq">
          <div>
            <h2 id="contact-faq" className="ac-h2">
              Before you write
            </h2>
          </div>
          <div className="ac-faq__paper">
            <WaxSeal />
            <Faq items={faqFor(links.length > 0)} />
          </div>
        </div>
      </section>
    </div>
  );
}
