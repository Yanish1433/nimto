import type { Metadata } from "next";
import Link from "next/link";
import Faq, { type FaqItem } from "@/components/marketing/Faq";
import RsvpPreview from "@/components/marketing/RsvpPreview";
import SampleSwitcher, { type Sample } from "@/components/marketing/SampleSwitcher";
import EnvelopeOpen from "@/components/motion/EnvelopeOpen";
import Reveal from "@/components/motion/Reveal";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";
import SectionHeading from "@/components/ui/SectionHeading";
import { sampleWedding, sampleWeddings } from "@/lib/sample-wedding";
import { weddingHost, weddingUrl } from "@/lib/site";
import { sampleSlugFor, showcases } from "@/lib/template-showcase";

export const metadata: Metadata = {
  title: "Nimto: wedding invitation websites for Nepal",
  description:
    "Make a wedding website for every ceremony, in English and Nepali, with dates in BS and AD. RSVP per ceremony is coming soon.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Nimto: wedding invitation websites for Nepal",
    description: "Every ceremony on one link, in English and Nepali, with dates in BS and AD.",
    url: "/",
  },
};

const faq: FaqItem[] = [
  {
    q: "Do our guests need an app or an account?",
    a: "No. The link opens in any phone browser, straight from WhatsApp. When RSVP opens, guests will only type their phone number to answer.",
  },
  {
    q: "Can we write everything in Nepali too?",
    a: "Yes. Names, your story and the notes for each ceremony have an English and a Nepali field, and the page shows both.",
  },
  {
    q: "Do we enter the date in BS or AD?",
    a: "Pick the date once and Nimto shows it in both calendars, for example 22 April 2027 and ९ बैशाख २०८४.",
  },
  {
    q: "What will our link look like?",
    a: `Your names, then our domain: ${weddingHost("ram-sita")}. You choose the first part when you claim your address.`,
  },
  {
    q: "When can guests see our site?",
    a: "Once publishing opens, soon. Until then you can claim your address and fill in everything; nobody else sees it.",
  },
  {
    q: "What does premium cost?",
    a: "Prices are not set yet. Free sites stay free, and premium will be paid with eSewa or Khalti when it opens.",
  },
];

export default function Home() {
  const { couple, date, slug, events, story } = sampleWedding;
  const premiumCouple = sampleWeddings.find((w) => w.template === "dabu")!.couple;
  const sampleUrl = weddingUrl(slug);
  const ceremonies = events.map((e) => ({ id: e.id, name: e.name, time: e.time }));

  const samples: Sample[] = sampleWeddings.map((w) => {
    const show = showcases.find((s) => s.templateId === w.template)!;
    return {
      key: w.slug,
      label: `${show.name}, ${show.premium ? "premium" : "free"}`,
      shot: show.shot,
      alt: show.shotAlt,
      url: weddingUrl(w.slug),
      host: weddingHost(w.slug),
    };
  });
  const free = showcases.filter((s) => !s.premium);

  return (
    <>
      {/* 1. Hero: what it is, for whom, the main action, the real product. */}
      <section className="mk-section mk-hero" aria-labelledby="hero-title">
        <div className="nm-wrap">
          <div className="mk-hero__head">
            <h1 id="hero-title" className="mk-hero__title">
              Wedding invitation websites for Nepal
            </h1>
            <div className="mk-hero__side">
              <p className="mk-hero__lead">
                Every ceremony on one link, like <span className="mk-hero__host">{weddingHost(slug)}</span>, in
                English and Nepali with the date in AD and BS. Start free with the Sindoor design.
              </p>
              <p lang="ne" className="mk-hero__ne">
                तपाईंको निम्तो, एउटै लिंकमा।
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
                  small={{ suffix: "-640", width: 640 }}
                  sizes="(min-width: 1024px) 760px, 72vw"
                  priority
                />
              </DeviceFrame>
              <DeviceFrame kind="phone" className="mk-devices__phone">
                <Screenshot
                  src="/marketing/dabu-phone"
                  alt={`${premiumCouple.first.en} and ${premiumCouple.second.en}'s sample wedding site in the Dabu design, on a phone`}
                  width={390}
                  height={844}
                />
              </DeviceFrame>
            </div>
          </div>
        </div>
      </section>

      {/* 2. The envelope moment, with what the card holds. */}
      <section className="mk-section mk-dark" id="envelope" aria-labelledby="envelope-title">
        <div className="nm-wrap mk-envelope__grid">
          <div className="mk-envelope__text">
            <SectionHeading
              id="envelope-title"
              title="A nimto still arrives in an envelope"
              lead="This is Nimto’s opening: the seal breaks and the card slides out. On a wedding site the design opens its own way: Sindoor parts two doors marked शुभ and विवाह, Dabu lifts its shutters."
            />
            <ul className="mk-cer" aria-label={`${couple.first.en} and ${couple.second.en}’s ceremonies`}>
              {events.map((e) => (
                <li key={e.id} className="mk-cer__row">
                  <span className="mk-cer__name">{e.name}</span>
                  <span className="mk-cer__meta">
                    {e.time} · {e.venue}
                  </span>
                </li>
              ))}
            </ul>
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

      {/* 3. Live sample: switch between the two real sample weddings. */}
      <section className="mk-section" id="sample" aria-labelledby="sample-title">
        <div className="nm-wrap mk-split">
          <Reveal className="mk-split__text">
            <SectionHeading
              id="sample-title"
              title="Two sample weddings you can open now"
              lead="Ram and Sita’s sample uses Sindoor, the free design. Sujan and Anjali’s uses Dabu, a premium one. Switch the phone between them, then open the real site."
            />
          </Reveal>
          <div className="mk-split__art">
            <SampleSwitcher samples={samples} />
          </div>
        </div>
      </section>

      {/* 4. How it works. */}
      <section className="mk-section mk-surface" id="how" aria-labelledby="how-title">
        <div className="nm-wrap">
          <SectionHeading
            id="how-title"
            title="Three steps to your wedding website"
            lead="Fill in the editor on your phone or laptop today. It saves as you type, so you can stop and come back."
          />
          <ol className="mk-steps">
            <Reveal as="li" className="mk-step">
              <div className="mk-step__ui" aria-hidden="true">
                <span className="mk-field">
                  <span className="mk-field__label">Wedding date</span>
                  <span className="mk-field__value">22 April 2027</span>
                </span>
                <span className="mk-field mk-field--auto">
                  <span className="mk-field__label">In BS</span>
                  <span className="mk-field__value" lang="ne">
                    ९ बैशाख २०८४
                  </span>
                </span>
              </div>
              <h3 className="mk-step__title">1. Add your names and the date</h3>
              <p>Type the date once in AD or BS. Nimto writes the other calendar for you.</p>
            </Reveal>
            <Reveal as="li" className="mk-step" delay={100}>
              <div className="mk-step__ui" aria-hidden="true">
                {["Mehendi", "Janti", "Reception"].map((n) => (
                  <span key={n} className="mk-chip">
                    {n}
                  </span>
                ))}
                <span className="mk-chip mk-chip--add">Add a ceremony</span>
              </div>
              <h3 className="mk-step__title">2. Add each ceremony</h3>
              <p>Haldi, Mehendi, Janti, Reception: each gets its own time, place and dress code.</p>
            </Reveal>
            <Reveal as="li" className="mk-step" delay={200}>
              <div className="mk-step__ui" aria-hidden="true">
                <span className="mk-bubble">
                  You’re invited to our wedding
                  <span className="mk-bubble__link">{weddingHost(slug)}</span>
                </span>
              </div>
              <h3 className="mk-step__title">
                3. Share one link <span className="nm-badge">Coming soon</span>
              </h3>
              <p>When publishing opens, send your link on WhatsApp. Guests open it in their browser, no app needed.</p>
            </Reveal>
          </ol>
        </div>
      </section>

      {/* 5. RSVP per ceremony. */}
      <section className="mk-section" id="rsvp" aria-labelledby="rsvp-title">
        <div className="nm-wrap mk-split mk-split--wide">
          <Reveal className="mk-split__text">
            <SectionHeading
              id="rsvp-title"
              title="Coming soon: RSVP for each ceremony"
              lead="A family invited to the Mehendi and the Reception will answer for each one, and you will see the count per ceremony and who has not replied. RSVP is not open on wedding sites yet."
            />
            <p className="mk-note">A preview of what is coming: answer for the Sharma family.</p>
          </Reveal>
          <div className="mk-split__art">
            <RsvpPreview ceremonies={ceremonies} family="Sharma" size={4} />
          </div>
        </div>
      </section>

      {/* 6. English and Nepali side by side. */}
      <section className="mk-section mk-surface" id="languages" aria-labelledby="languages-title">
        <div className="nm-wrap">
          <SectionHeading
            id="languages-title"
            title="English and Nepali on the same page"
            lead="Write your story in both languages. Every date shows in AD and in BS, so grandparents and cousins abroad read the same nimto."
          />
          <div className="mk-bilingual">
            <Reveal className="mk-bilingual__col">
              <p className="mk-bilingual__lang">English</p>
              <p className="mk-bilingual__names">
                {couple.first.en} &amp; {couple.second.en}
              </p>
              <p className="mk-bilingual__date">{date.ad}</p>
              <p className="mk-bilingual__story">{story.en}</p>
            </Reveal>
            <Reveal className="mk-bilingual__col" lang="ne" delay={120}>
              <p className="mk-bilingual__lang">नेपाली</p>
              <p className="mk-bilingual__names">
                {couple.first.ne} र {couple.second.ne}
              </p>
              <p className="mk-bilingual__date">{date.bs}</p>
              <p className="mk-bilingual__story">{story.ne}</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 7. Designs. */}
      <section className="mk-section" id="designs" aria-labelledby="designs-title">
        <div className="nm-wrap">
          <div className="mk-head-row">
            <SectionHeading
              id="designs-title"
              title="Three free designs, more on the way"
              lead="Sindoor is ready today. Lokta and Janti are being built, and premium designs like Dabu come with premium."
            />
            <Link href="/templates" className="nm-btn nm-btn--secondary">
              See every design
            </Link>
          </div>
          <ul className="mk-designs">
            {free.map((s, i) => {
              const live = sampleSlugFor(s.templateId);
              return (
                <Reveal as="li" key={s.key} className="mk-design" delay={i * 100}>
                  <DeviceFrame kind="phone" className="mk-design__phone">
                    <Screenshot src={s.shot} alt={s.shotAlt} width={390} height={844} className="mk-cover" />
                  </DeviceFrame>
                  <div className="mk-design__meta">
                    <h3 className="mk-design__name">{s.name}</h3>
                    {live ? (
                      <a href={weddingUrl(live)} className="nm-link">
                        See {s.name} live
                      </a>
                    ) : (
                      <span className="nm-badge">Coming soon</span>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 8. Free and premium. */}
      <section className="mk-section mk-surface" id="pricing" aria-labelledby="pricing-title">
        <div className="nm-wrap">
          <SectionHeading
            id="pricing-title"
            title="Start free today. Premium is coming soon."
            lead="The editor is free and open now. Publishing, RSVP and photos are being built; premium adds designs and more photos, with prices when it opens."
          />
          <div className="mk-plans">
            <Reveal className="mk-plan">
              <div className="mk-plan__head">
                <h3 className="mk-plan__name">Free</h3>
              </div>
              <ul className="mk-plan__list">
                <li>The Sindoor design, with Lokta and Janti when they are ready</li>
                <li>Every ceremony with its time, place and dress code</li>
                <li>English and Nepali, AD and BS dates</li>
                <li>
                  RSVP for each ceremony <span className="nm-badge">Coming soon</span>
                </li>
                <li>
                  Up to 15 photos in the gallery <span className="nm-badge">Coming soon</span>
                </li>
                <li>
                  Publishing, with a small “Made with Nimto” line <span className="nm-badge">Coming soon</span>
                </li>
              </ul>
              <Link href="/login" className="nm-btn nm-btn--primary">
                Make your nimto
              </Link>
            </Reveal>
            <Reveal className="mk-plan mk-plan--premium" delay={120}>
              <div className="mk-plan__head">
                <h3 className="mk-plan__name">Premium</h3>
                <span className="nm-badge">Coming soon</span>
              </div>
              <ul className="mk-plan__list">
                <li>Everything in Free</li>
                <li>Premium designs, such as Dabu</li>
                <li>Up to 50 photos in the gallery</li>
                <li>No “Made with Nimto” line</li>
                <li>Pay with eSewa or Khalti</li>
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 9. Questions. */}
      <section className="mk-section" id="questions" aria-labelledby="questions-title">
        <div className="nm-wrap mk-split mk-split--faq">
          <div className="mk-split__text">
            <SectionHeading id="questions-title" title="Questions couples ask" />
            <p className="mk-note">
              Something else?{" "}
              <Link href="/contact" className="nm-link">
                Contact us
              </Link>
            </p>
          </div>
          <div className="mk-split__art">
            <Faq items={faq} />
          </div>
        </div>
      </section>
    </>
  );
}
