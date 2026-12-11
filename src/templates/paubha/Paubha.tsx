import { Allura, EB_Garamond, Noto_Serif_Devanagari } from "next/font/google";
import type { Bilingual, Wedding } from "@/lib/wedding";
// The phone link rules are the same on every premium card.
import { telHref, whatsappHref } from "../mangal/text";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import { ALLURA, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import "../shared/shared.css";
import { Corners, Divider, Painting } from "./Art";
import { INIT_SCRIPT } from "./motion-env";
import Opening from "./Opening";
import PaubhaMotion from "./PaubhaMotion";
import "./paubha.css";
import Framed from "../shared/Framed";

// Allura: the names, a looping gold hand (Latin only; a Devanagari name falls back to the serif with its own size).
// Noto Serif Devanagari: all Nepali text. EB Garamond: English body text.
const allura = Allura({ subsets: ["latin"], weight: "400", variable: "--font-allura", display: "swap", preload: false });
const garamond = EB_Garamond({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-garamond", display: "swap", preload: false });
const notoDeva = Noto_Serif_Devanagari({ subsets: ["devanagari", "latin"], weight: ["500", "600"], variable: "--font-noto-deva", display: "swap", preload: false });

const has = (b?: Bilingual) => !!b && (!!b.en.trim() || !!b.ne.trim());
const DEVANAGARI = /[ऀ-ॿ]/;
// The card's names are in Latin script in both languages; Nepali only when there is no other name (a draft).
const cardName = (name: Bilingual) => name.en.trim() || name.ne;

// Short names share one line as on the printed card; long ones are set smaller and wrap.
function nameSize(a: string, b: string) {
  const longest = Math.max(a.length, b.length);
  return longest <= 8 ? "s" : longest <= 16 ? "m" : longest <= 32 ? "l" : "xl";
}

function Name({ text }: { text: string }) {
  const ne = DEVANAGARI.test(text);
  return (
    <span className={ne ? "pbh-nm pbh-nm-ne" : "pbh-nm"} lang={ne ? "ne" : "en"} style={nameFit(text, text, ALLURA)}>
      {text}
    </span>
  );
}

// preview: the editor and the design picker show the card static: nothing rolled up, no scroll lock, no motion.
export default function Paubha({ wedding, preview = false }: { wedding: Wedding; preview?: boolean }) {
  const { couple, city, venue, mapUrl, events, story, info, photos, groomParents, brideParents, families } = wedding;
  const contacts = wedding.contacts ?? [];
  const d = dateParts(wedding);
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const hasMap = mapUrl.startsWith("https://");
  const first = cardName(couple.first);
  const second = cardName(couple.second);
  const alt = `${first} and ${second}`;
  const dateText = d.ok
    ? {
        en: `${d.weekday.en}, ${Number(d.day.en)} ${d.month.en} ${d.year.en}`,
        ne: `${d.weekday.ne}, ${d.bs.ne || `${d.month.ne} ${d.day.ne}, ${d.year.ne}`}`,
      }
    : null;

  return (
    <div data-tpl="paubha" data-lang="en" className={`pbh ${allura.variable} ${garamond.variable} ${notoDeva.variable}`} suppressHydrationWarning>
      {/* Before paint, JS only: arms the motion (data-pbm) and rolls the scroll up (data-pb). No JS, nothing hidden. */}
      {!preview && <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />}
      {!preview && <Opening first={couple.first} second={couple.second} />}
      {!preview && <PaubhaMotion />}
      <LangToggle />
      <div className="pbh-w">
        <main className="pbh-main">
          {/* The bare wall above the scroll: room for the cord and the buttons. */}
          <div className="pbh-wall" aria-hidden="true">
            <i className="pbh-cord" />
          </div>
          <div className="pbh-rod pbh-rod-top" aria-hidden="true" />

          <div className="pbh-hang">
            <div className="pbh-body">
              {/* The first screen: the painting and the words, as on the printed card. */}
              <div className="pbh-first">
                <div className="pbh-red pbh-red-paint">
                  <Painting />
                </div>
                <div className="pbh-red pbh-red-words">
                  <div className="pbh-ivory pbh-words">
                    <Corners />
                    <p className="pbh-shubh" lang="ne">
                      शुभ विवाह
                    </p>
                    <h1 className={`pbh-names pbh-names-${nameSize(first, second)}`} aria-label={alt}>
                      <Name text={first} />
                      <span className="pbh-amp">&amp;</span>
                      <Name text={second} />
                    </h1>
                    <Divider eager />
                    {(has(groomParents) || has(brideParents) || has(families)) && (
                      <div className="pbh-parents">
                        {has(groomParents) && groomParents && (
                          <p className="pbh-parent">
                            <T en={`Son of ${groomParents.en || groomParents.ne}`} ne={groomParents.ne ? `सुपुत्र: ${groomParents.ne}` : ""} />
                          </p>
                        )}
                        {has(brideParents) && brideParents && (
                          <p className="pbh-parent">
                            <T en={`Daughter of ${brideParents.en || brideParents.ne}`} ne={brideParents.ne ? `सुपुत्री: ${brideParents.ne}` : ""} />
                          </p>
                        )}
                        {has(families) && families && (
                          <p className="pbh-families">
                            <T en={`With regards: ${families.en || families.ne}`} ne={families.ne ? `स्वागतकर्ता: ${families.ne}` : ""} />
                          </p>
                        )}
                      </div>
                    )}
                    <p className="pbh-invite">
                      <T en="request the pleasure of your company" ne="हजुरको गरिमामय उपस्थितिको हार्दिक अनुरोध गर्दछौँ" />
                    </p>
                    {(dateText || d.raw || city) && (
                      <p className="pbh-when">
                        {(dateText || d.raw) && (
                          <span className="pbh-date" data-tour="date">
                            {dateText ? <T {...dateText} /> : d.raw}
                          </span>
                        )}
                        {city && <span className="pbh-city">{city}</span>}
                      </p>
                    )}
                    {(venue || d.time) && (
                      <p className="pbh-where">
                        {venue && <span className="pbh-place">{venue}</span>}
                        {d.time && (
                          <span className="pbh-time">
                            <T en={`${d.time.en} onwards`} ne={`${d.time.ne} देखि`} />
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Further down the scroll. Every section is left out when it has nothing to show. */}
              <div className="pbh-more">
                <div className="pbh-red pbh-red-more">
                  {events.length > 0 && (
                    <section className="pbh-ivory pbh-sec" aria-labelledby="pbh-events" data-tour="events">
                      <Heading id="pbh-events" {...WORDS.ceremonies} />
                      <ol className="pbh-events">
                        {events.map((e) => (
                          <li key={e.id} className="pbh-event">
                            <h3>{e.name}</h3>
                            {e.time && <p className="pbh-event-time">{e.time}</p>}
                            {e.venue && <p>{e.venue}</p>}
                            {e.dressCode && (
                              <p className="pbh-event-dress">
                                <T {...WORDS.dress} />: {e.dressCode}
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}

                  {cover && (
                    <section className="pbh-ivory pbh-sec" aria-label={alt}>
                      <Divider />
                      <div className="pbh-cover">
                        <Framed photo={cover} own>
                          {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload; sized by width/height so nothing shifts */}
                          <img src={cover.url} width={cover.width} height={cover.height} alt={alt} loading="lazy" decoding="async" />
                        </Framed>
                      </div>
                    </section>
                  )}

                  {gallery.length > 0 && (
                    <section className="pbh-ivory pbh-sec" aria-labelledby="pbh-gallery">
                      <Heading id="pbh-gallery" {...WORDS.gallery} />
                      <div className="pbh-gallery">
                        <Gallery photos={gallery} label={`${alt}, photograph`} />
                      </div>
                    </section>
                  )}

                  {(story.en || story.ne) && (
                    <section className="pbh-ivory pbh-sec pbh-story" aria-labelledby="pbh-story">
                      <Heading id="pbh-story" {...WORDS.story} />
                      <p className="pbh-prose">
                        <T en={story.en} ne={story.ne} />
                      </p>
                    </section>
                  )}

                  {(venue || city || hasMap || info.title || info.body) && (
                    <section className="pbh-ivory pbh-sec pbh-venue" aria-labelledby="pbh-venue" data-tour="where">
                      <Heading id="pbh-venue" {...WORDS.venue} />
                      {venue && <p className="pbh-venue-name">{venue}</p>}
                      {city && <p className="pbh-prose">{city}</p>}
                      {hasMap && (
                        <a className="pbh-button" href={mapUrl}>
                          <T {...WORDS.maps} />
                        </a>
                      )}
                      {(info.title || info.body) && (
                        <div className="pbh-info">
                          {info.title && <h3>{info.title}</h3>}
                          {info.body && <p>{info.body}</p>}
                        </div>
                      )}
                    </section>
                  )}

                  {(has(families) || contacts.length > 0) && (
                    <section className="pbh-ivory pbh-sec pbh-regards" aria-label="Regards">
                      <Divider />
                      <p className="pbh-prose">
                        <T en="With warm regards and best compliments" ne="हार्दिक शुभकामनासहित" />
                      </p>
                      {has(families) && families && (
                        <p className="pbh-venue-name">
                          <T en={families.en || families.ne} ne={families.ne} />
                        </p>
                      )}
                      {contacts.length > 0 && (
                        <ul className="pbh-contacts" aria-label="Contacts">
                          {contacts.map((c, i) => {
                            const tel = telHref(c.phone);
                            const wa = whatsappHref(c.phone);
                            return (
                              <li key={`${c.phone}-${i}`}>
                                {c.name && <span className="pbh-contact-name">{c.name}</span>}
                                {tel ? (
                                  <a className="pbh-contact-phone" href={tel}>
                                    {c.phone}
                                  </a>
                                ) : (
                                  <span className="pbh-contact-phone">{c.phone}</span>
                                )}
                                {wa && (
                                  <a className="pbh-wa" href={wa} aria-label={`WhatsApp ${c.name || c.phone}`} rel="noopener">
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

                  <section className="pbh-ivory pbh-sec pbh-rsvp" aria-labelledby="pbh-rsvp">
                    <Heading id="pbh-rsvp" en="Will you join us?" ne="तपाईं आउनुहुन्छ?" />
                    <button type="button" className="pbh-button" disabled>
                      <T en="RSVP opens soon" ne="जवाफ पठाउने सुविधा चाँडै" />
                    </button>
                  </section>
                </div>
              </div>
            </div>

            {/* Only in the opening: the rest of the cloth, still rolled round the lower rod. */}
            {!preview && (
              <div className="pbh-roller" aria-hidden="true">
                <i className="pbh-roll" />
                <i className="pbh-rod" />
              </div>
            )}
          </div>

          <div className="pbh-rod pbh-rod-bottom" aria-hidden="true" />
        </main>
        <p className="pbh-made">Made with Nimto</p>
      </div>
    </div>
  );
}

function Heading({ id, en, ne }: { id: string; en: string; ne: string }) {
  return (
    <>
      <Divider />
      <h2 id={id} className="pbh-heading">
        <T en={en} ne={ne} />
      </h2>
    </>
  );
}
