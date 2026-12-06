import type { Metadata } from "next";
import Link from "next/link";
import { weddingHost } from "@/lib/site";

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
    <>
      <section className="mk-page-head" aria-labelledby="about-title">
        <div className="nm-wrap">
          <h1 id="about-title" className="mk-page-head__title nm-enter">
            Nimto puts a Nepali wedding on one link
          </h1>
          <p className="mk-page-head__lead nm-enter">
            A nimto is the invitation card a family sends for a wedding. Nimto keeps that card and adds what paper
            cannot do: every ceremony in one place, and soon a way to know who is coming.
          </p>
        </div>
      </section>

      <section className="mk-band mk-surface" aria-labelledby="about-cards">
        <div className="nm-wrap">
          <div className="mk-prose">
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
        </div>
      </section>

      <section className="mk-band" aria-labelledby="about-link">
        <div className="nm-wrap">
          <div className="mk-prose">
            <h2 id="about-link">One link holds every ceremony</h2>
            <p>
              Each couple claims an address like {weddingHost("ram-sita")} and fills in each ceremony with its time,
              place and dress code. The date shows in AD and in BS, and names and your story read in English and in
              Nepali. Publishing opens soon; then the link opens straight from WhatsApp.
            </p>
          </div>
        </div>
      </section>

      <section className="mk-band mk-surface" aria-labelledby="about-rsvp">
        <div className="nm-wrap">
          <div className="mk-prose">
            <h2 id="about-rsvp">Coming soon: who is coming to each ceremony</h2>
            <p>
              Next, guests will answer for each ceremony they are invited to. The couple will see a count for every
              event and a list of families who have not replied, so the caterer gets a number and the reminders go to
              the right people.
            </p>
            <p>
              <Link href="/login" className="nm-btn nm-btn--primary">
                Make your nimto
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
