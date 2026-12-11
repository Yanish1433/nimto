import { Kalam, Kaushan_Script, Lora } from "next/font/google";
import type { Bilingual, Wedding } from "@/lib/wedding";
// The phone link rules are the same on every premium card.
import { telHref, whatsappHref } from "../mangal/text";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import { KAUSHAN, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import "../shared/shared.css";
import { at, Border, Painted, Pic } from "./Art";
import MithilaMotion from "./MithilaMotion";
import { INIT_SCRIPT } from "./motion-env";
import Opening from "./Opening";
import "./mithila.css";
import Framed from "../shared/Framed";

// Kaushan Script: the names, a brush hand (Latin only; a Devanagari name falls back to Kalam with its own size).
// Kalam: all Nepali text, hand-drawn like the painting. Lora: English body text.
const kaushan = Kaushan_Script({ subsets: ["latin"], weight: "400", variable: "--font-kaushan", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-lora", display: "swap", preload: false });
const kalam = Kalam({ subsets: ["devanagari", "latin"], weight: ["400", "700"], variable: "--font-kalam", display: "swap", preload: false });

const has = (b?: Bilingual) => !!b && (!!b.en.trim() || !!b.ne.trim());
const DEVANAGARI = /[ऀ-ॿ]/;
// The card's names are in Latin script in both languages; Nepali only when there is no other name (a draft).
const cardName = (name: Bilingual) => name.en.trim() || name.ne;

// The arch is a painting and cannot stretch, so long names are set smaller and wrap.
function nameSize(...names: string[]) {
  const n = Math.max(...names.map((x) => x.length));
  return n <= 9 ? "s" : n <= 16 ? "m" : n <= 32 ? "l" : "xl";
}

function Name({ text }: { text: string }) {
  const ne = DEVANAGARI.test(text);
  return (
    <span className={ne ? "mtp-nm mtp-nm-ne" : "mtp-nm"} lang={ne ? "ne" : "en"} style={nameFit(text, text, KAUSHAN)}>
      {text}
    </span>
  );
}

// preview: the editor and the design picker show the card static: no painting, no scroll lock, no motion.
export default function Mithila({ wedding, preview = false }: { wedding: Wedding; preview?: boolean }) {
  const { couple, city, venue, mapUrl, events, story, info, photos, groomParents, brideParents, families } = wedding;
  const contacts = wedding.contacts ?? [];
  const d = dateParts(wedding);
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const hasMap = mapUrl.startsWith("https://");
  const first = cardName(couple.first);
  const second = cardName(couple.second);
  const alt = `${first} and ${second}`;
  const place = [venue, city].filter(Boolean).join(", ");

  return (
    <div data-tpl="mithila" data-lang="en" className={`mtp ${kaushan.variable} ${lora.variable} ${kalam.variable}`} suppressHydrationWarning>
      {/* Before paint, JS only: arms the motion (data-mtm) and blanks the sheet (data-mt). No JS, nothing hidden. */}
      {!preview && <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />}
      {!preview && <Opening first={couple.first} second={couple.second} />}
      {!preview && <MithilaMotion />}
      <LangToggle />
      <div className="mtp-w">
        <main className="mtp-main">
          <Border />

          {/* The first screen: the painted card, as on the printed one, down to the date panel. */}
          <div className="mtp-card">
            <div className="mtp-hero">
              <Painted ink="sun" layers={["sun-rays", "sun-face"]} className="mtp-sun" delay={0.55} eager />
              <Painted ink="peacock" layers={["peacock-tail", "peacock-body"]} className="mtp-peacock mtp-peacock-l" delay={0.75} />
              <Painted ink="peacock" layers={["peacock-tail", "peacock-body"]} className="mtp-peacock mtp-peacock-r mtp-r" delay={0.95} />
              <div className="mtp-decor" aria-hidden="true">
                {(["l", "r"] as const).map((side) => (
                  <div key={side} className={`mtp-half mtp-half-${side}`}>
                    {["a", "b"].map((spot) => (
                      <div key={spot} className={`mtp-piece mtp-fade mtp-sprig-${spot}`} style={at(1.45)}>
                        <Pic name="vine" />
                      </div>
                    ))}
                    <div className="mtp-piece mtp-fade mtp-bird" style={at(1.4)}>
                      <Pic name="bird" />
                    </div>
                    {[
                      ["flower-1", "a"],
                      ["flower-2", "b"],
                      ["flower-4", "c"],
                      ["flower-3", "d"],
                      ["flower-5", "e"],
                      ["flower-7", "f"],
                      ["flower-1", "g"],
                      ["flower-2", "h"],
                    ].map(([name, spot], i) => (
                      <div key={spot} className={`mtp-piece mtp-fade mtp-flora mtp-flora-${spot}`} style={at(1.4 + i * 0.07)}>
                        <Pic name={name as "flower-1"} />
                      </div>
                    ))}
                    <div className="mtp-piece mtp-fade mtp-leaf" style={at(1.7)}>
                      <Pic name="lotus-leaf" />
                    </div>
                  </div>
                ))}
              </div>
              {/* The raw fish look left, so they sit right of the arch; their mirror sits left. */}
              <Painted ink="fish-pair" layers={["fish-pair"]} className="mtp-fish mtp-fish-l mtp-r" delay={1.2} />
              <Painted ink="fish-pair" layers={["fish-pair"]} className="mtp-fish mtp-fish-r" delay={1.3} />
              <Painted ink="arch-frame" layers={["arch-frame"]} className="mtp-arch" delay={1} eager />
              <Painted ink="lotus" layers={["lotus"]} className="mtp-lotus mtp-lotus-l" delay={1.45} />
              <Painted ink="lotus" layers={["lotus"]} className="mtp-lotus mtp-lotus-r mtp-r" delay={1.55} />

              <div className="mtp-inside">
                <p className="mtp-shubh mtp-t" lang="ne">
                  शुभ विवाह
                </p>
                <p className="mtp-invite mtp-t">
                  <T en="Together with our families" ne="सपरिवार निमन्त्रणा" />
                </p>
                <h1 className={`mtp-names mtp-names-${nameSize(first, second)}`} aria-label={alt}>
                  <Name text={first} />
                  <span className="mtp-amp mtp-t">&amp;</span>
                  <Name text={second} />
                </h1>
              </div>
            </div>

            {(has(groomParents) || has(brideParents) || has(families)) && (
              <div className="mtp-parents mtp-t">
                {has(groomParents) && groomParents && (
                  <p className="mtp-st mtp-parent">
                    <T en={`Son of ${groomParents.en || groomParents.ne}`} ne={groomParents.ne ? `सुपुत्र: ${groomParents.ne}` : ""} />
                  </p>
                )}
                {has(brideParents) && brideParents && (
                  <p className="mtp-st mtp-parent">
                    <T en={`Daughter of ${brideParents.en || brideParents.ne}`} ne={brideParents.ne ? `सुपुत्री: ${brideParents.ne}` : ""} />
                  </p>
                )}
                {has(families) && families && (
                  <p className="mtp-st mtp-families">
                    <T en={`With regards: ${families.en || families.ne}`} ne={families.ne ? `स्वागतकर्ता: ${families.ne}` : ""} />
                  </p>
                )}
              </div>
            )}

            {(d.ok || d.raw || place || d.time) && (
              <div className="mtp-panel mtp-when mtp-t">
                {d.ok ? (
                  <p className="mtp-st mtp-date" data-tour="date">
                    <T
                      en={`${d.weekday.en}, ${Number(d.day.en)} ${d.month.en} ${d.year.en}`}
                      ne={`${d.weekday.ne}, ${d.bs.ne || `${d.month.ne} ${d.day.ne}, ${d.year.ne}`}`}
                    />
                  </p>
                ) : (
                  d.raw && (
                    <p className="mtp-st mtp-date" data-tour="date">
                      {d.raw}
                    </p>
                  )
                )}
                {place && (
                  <p className="mtp-st mtp-place">
                    <T en={`Venue: ${place}`} ne={`स्थान: ${place}`} />
                  </p>
                )}
                {d.time && (
                  <p className="mtp-st mtp-time">
                    <T en={`Time: ${d.time.en} onwards`} ne={`समय: ${d.time.ne} देखि`} />
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Below the card. Every section is left out when it has nothing to show. */}
          <div className="mtp-more">
            {events.length > 0 && (
              <section className="mtp-section" aria-labelledby="mtp-events" data-tour="events">
                <Heading id="mtp-events" {...WORDS.ceremonies} />
                <ol className="mtp-events">
                  {events.map((e) => (
                    <li key={e.id} className="mtp-event">
                      <div className="mtp-motif" aria-hidden="true">
                        <Pic name="event-motif" />
                      </div>
                      <div className="mtp-panel mtp-rv">
                        <h3>{e.name}</h3>
                        {e.time && <p className="mtp-event-time">{e.time}</p>}
                        {e.venue && <p>{e.venue}</p>}
                        {e.dressCode && (
                          <p className="mtp-event-dress">
                            <T {...WORDS.dress} />: {e.dressCode}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {cover && (
              <section className="mtp-section" aria-label={alt}>
                <Divider />
                <div className="mtp-cover mtp-rv">
                  <Framed photo={cover} own>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload; sized by width/height so nothing shifts */}
                    <img src={cover.url} width={cover.width} height={cover.height} alt={alt} loading="lazy" decoding="async" />
                  </Framed>
                </div>
              </section>
            )}

            {gallery.length > 0 && (
              <section className="mtp-section" aria-labelledby="mtp-gallery">
                <Heading id="mtp-gallery" {...WORDS.gallery} />
                <div className="mtp-gallery mtp-rv">
                  <Gallery photos={gallery} label={`${alt}, photograph`} />
                </div>
              </section>
            )}

            {(story.en || story.ne) && (
              <section className="mtp-section" aria-labelledby="mtp-story">
                <Heading id="mtp-story" {...WORDS.story} />
                <p className="mtp-prose mtp-rv">
                  <T en={story.en} ne={story.ne} />
                </p>
              </section>
            )}

            {(place || hasMap || info.title || info.body) && (
              <section className="mtp-section" aria-labelledby="mtp-venue" data-tour="where">
                <Heading id="mtp-venue" {...WORDS.venue} />
                {venue && <p className="mtp-venue-name mtp-rv">{venue}</p>}
                {city && <p className="mtp-prose mtp-rv">{city}</p>}
                {hasMap && (
                  <a className="mtp-button mtp-rv" href={mapUrl}>
                    <T {...WORDS.maps} />
                  </a>
                )}
                {(info.title || info.body) && (
                  <div className="mtp-info mtp-rv">
                    {info.title && <h3>{info.title}</h3>}
                    {info.body && <p>{info.body}</p>}
                  </div>
                )}
              </section>
            )}

            {(has(families) || contacts.length > 0) && (
              <section className="mtp-section mtp-regards" aria-label="Regards">
                <Divider />
                <p className="mtp-prose mtp-rv">
                  <T en="With warm regards and best compliments" ne="हार्दिक शुभकामनासहित" />
                </p>
                {has(families) && families && (
                  <p className="mtp-venue-name mtp-rv">
                    <T en={families.en || families.ne} ne={families.ne} />
                  </p>
                )}
                {contacts.length > 0 && (
                  <ul className="mtp-contacts mtp-rv" aria-label="Contacts">
                    {contacts.map((c, i) => {
                      const tel = telHref(c.phone);
                      const wa = whatsappHref(c.phone);
                      return (
                        <li key={`${c.phone}-${i}`}>
                          {c.name && <span className="mtp-contact-name">{c.name}</span>}
                          {tel ? (
                            <a className="mtp-contact-phone" href={tel}>
                              {c.phone}
                            </a>
                          ) : (
                            <span className="mtp-contact-phone">{c.phone}</span>
                          )}
                          {wa && (
                            <a className="mtp-wa" href={wa} aria-label={`WhatsApp ${c.name || c.phone}`} rel="noopener">
                              WhatsApp
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            <section className="mtp-section mtp-rsvp" aria-labelledby="mtp-rsvp">
              <Heading id="mtp-rsvp" en="Will you join us?" ne="तपाईं आउनुहुन्छ?" />
              <button type="button" className="mtp-button mtp-rv" disabled>
                <T en="RSVP opens soon" ne="जवाफ पठाउने सुविधा चाँडै" />
              </button>
            </section>

            {/* The foot of the printed card: the palanquin, the bamboo and kalash, the musicians. */}
            <div className="mtp-procession" aria-hidden="true">
              <div className="mtp-doli">
                <div className="mtp-bob">
                  <Pic name="doli" />
                </div>
              </div>
              <div className="mtp-bamboo">
                <Pic name="bamboo-kalash" />
              </div>
              <div className="mtp-musicians">
                <Pic name="musicians" />
              </div>
            </div>
          </div>
        </main>
        <p className="mtp-made">Made with Nimto</p>
      </div>
    </div>
  );
}

function Divider() {
  return (
    <div className="mtp-vine" aria-hidden="true">
      <Pic name="vine" />
    </div>
  );
}

function Heading({ id, en, ne }: { id: string; en: string; ne: string }) {
  return (
    <>
      <Divider />
      <h2 id={id} className="mtp-heading mtp-rv">
        <T en={en} ne={ne} />
      </h2>
    </>
  );
}
