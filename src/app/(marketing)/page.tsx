import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import EnvelopeOpen from "@/components/motion/EnvelopeOpen";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import SectionHeading from "@/components/ui/SectionHeading";
import { sampleWedding } from "@/lib/sample-wedding";
import { weddingHost, weddingUrl } from "@/lib/site";
import "@/components/motion/motion.css";

export const metadata: Metadata = {
  title: "Nimto: wedding invitation websites for Nepal",
  description:
    "Make a wedding website for every ceremony, in English and Nepali, with BS dates and RSVP per event. Share one link on WhatsApp.",
};

export default function Home() {
  const { couple, date, slug } = sampleWedding;
  const sampleUrl = weddingUrl(slug);

  return (
    <>
      <section className="mk-section mk-hero" aria-labelledby="hero-title">
        <div className="nm-wrap">
          <div className="mk-hero__head">
            <h1 id="hero-title" className="mk-hero__title nm-enter">
              Wedding invitation websites for Nepal
            </h1>
            <div className="mk-hero__side nm-enter" style={{ "--enter-delay": "120ms" } as CSSProperties}>
              <p className="mk-hero__lead">
                Every ceremony on one link, like <span className="mk-hero__host">{weddingHost(slug)}</span>. Guests read it in English or Nepali and RSVP to
                each event. Free with the Sindoor design.
                <span lang="ne" className="mk-hero__ne">
                  तपाईंको निम्तो, एउटै लिंकमा।
                </span>
              </p>
              <div className="mk-hero__actions">
                <Link href="/login" className="nm-btn nm-btn--primary">
                  Make your nimto
                </Link>
                <a href={sampleUrl} className="nm-btn nm-btn--secondary">
                  See a sample wedding
                </a>
              </div>
            </div>
          </div>
          <div className="mk-hero__stage">
            <div className="mk-devices">
              <DeviceFrame kind="laptop" className="mk-devices__laptop">
                <Screenshot
                  src="/marketing/sindoor-laptop"
                  alt={`${couple.first.en} and ${couple.second.en}'s sample wedding site in the Sindoor design`}
                  width={1200}
                  height={750}
                  priority
                />
              </DeviceFrame>
              <DeviceFrame kind="phone" className="mk-devices__phone">
                <Screenshot
                  src="/marketing/dabu-phone"
                  alt="Sujan and Anjali's sample wedding site in the Dabu design, on a phone"
                  width={390}
                  height={844}
                  priority
                />
              </DeviceFrame>
            </div>
          </div>
        </div>
      </section>

      <section className="mk-section mk-dark" id="envelope" aria-labelledby="envelope-title">
        <div className="nm-wrap mk-envelope__grid">
          <div className="mk-envelope__text">
            <SectionHeading
              id="envelope-title"
              title="The envelope opens on every guest’s phone"
              lead="Guests tap your link in WhatsApp and the card slides out with your names and the date in both calendars, the way a printed nimto comes out of its cover. One tap skips it."
            />
            <a href={sampleUrl} className="nm-link mk-envelope__link">
              Open {couple.first.en} and {couple.second.en}’s nimto
            </a>
          </div>
          <EnvelopeOpen
            className="mk-envelope__art"
            greeting={{ ne: "शुभ विवाह" }}
            names={{ ne: `${couple.first.ne} र ${couple.second.ne}`, en: `${couple.first.en} & ${couple.second.en}` }}
            details={{ en: date.ad, ne: date.bs }}
            seal="शुभ"
            colors={{ envelope: "#b3122e", card: "#fbf6ec", ink: "#231a16", names: "#b3122e", seal: "#e89b0c" }}
            replayLabel="Open the envelope again"
          />
        </div>
      </section>
    </>
  );
}
