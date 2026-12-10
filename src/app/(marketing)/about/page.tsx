import type { Metadata } from "next";
import Link from "next/link";
import { CeremonyTags, PostedEnvelope, PrintedCards, RouteLeg, WaxSeal } from "@/components/marketing/PostalArt";
import { weddingHost } from "@/lib/site";
import "@/components/marketing/about-contact.css";

export const metadata: Metadata = {
  title: "About Nimto: one link for a Nepali wedding",
  description:
    "Why Nimto exists: Nepali weddings have many ceremonies and printed cards travel slowly. One link carries every ceremony, in English and Nepali.",
  alternates: { canonical: "/about" },
  openGraph: { title: "About Nimto", url: "/about" },
};

// TODO(captain): add a short paragraph in your own words on who makes Nimto and why, if you want one.
export default function AboutPage() {
  return (
    <div className="ac-page">
      <section className="ac-head" aria-labelledby="about-title">
        <div className="nm-wrap ac-grid ac-grid--head">
          <div>
            <h1 id="about-title" className="ac-head__title nm-enter">
              Nimto puts a Nepali wedding on one link
            </h1>
            <p className="ac-head__lead nm-enter">
              A nimto is the invitation card a family sends for a wedding. Nimto keeps that card and adds what paper
              cannot do: every ceremony in one place, and soon a way to know who is coming.
            </p>
          </div>
          <PostedEnvelope marks={["Doha", "Sydney", "Dallas"]} />
        </div>
      </section>

      <RouteLeg id="ac-leg-1" from={75} to={25} />

      <section className="ac-band" aria-labelledby="about-cards">
        <div className="nm-wrap ac-grid ac-grid--flip">
          <div className="ac-prose">
            <h2 id="about-cards">Printed cards travel slowly</h2>
            <p>
              Cards are printed weeks ahead, carried from house to house, and posted or photographed for relatives in
              Doha, Sydney or Dallas. When a time or a venue changes, the cards cannot change with it.
            </p>
            <p>
              A wedding is also more than one day. Haldi, Mehendi, the Janti and the Reception each have their own time,
              place and guest list, and a single card rarely fits them all.
            </p>
          </div>
          <PrintedCards />
        </div>
      </section>

      <RouteLeg id="ac-leg-2" from={25} to={75} />

      <section className="ac-band" aria-labelledby="about-link">
        <div className="nm-wrap ac-grid">
          <div className="ac-prose">
            <h2 id="about-link">One link holds every ceremony</h2>
            <p>
              Each couple claims an address like {weddingHost("ram-sita")} and fills in each ceremony with its time,
              place and dress code. The date shows in AD and in BS, and names and your story read in English and in
              Nepali. Publishing opens soon; then the link opens straight from WhatsApp.
            </p>
          </div>
          <CeremonyTags names={["Haldi", "Mehendi", "Janti", "Reception"]} />
        </div>
      </section>

      <RouteLeg id="ac-leg-3" from={75} to={50} />

      <section className="ac-band ac-band--last" aria-labelledby="about-start">
        <div className="nm-wrap">
          <div className="ac-start">
            <div className="ac-prose">
              <h2 id="about-start">Start tonight</h2>
              <p>It is free to start, and nobody sees your page until you publish it.</p>
              <p>
                <Link href="/login" className="nm-btn nm-btn--primary">
                  Make your nimto
                </Link>
              </p>
            </div>
            <WaxSeal />
          </div>
        </div>
      </section>
    </div>
  );
}
