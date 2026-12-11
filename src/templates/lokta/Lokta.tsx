import { Cormorant_Garamond, Great_Vibes, Tiro_Devanagari_Hindi } from "next/font/google";
import type { CSSProperties } from "react";
import type { Bilingual, Wedding } from "@/lib/wedding";
// The phone link rules are the same on both premium cards.
import { telHref, whatsappHref } from "../mangal/text";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import { GREAT_VIBES, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import "../shared/shared.css";
import { Flourish, Pic, Roof } from "./Art";
import LoktaMotion from "./LoktaMotion";
import { INIT_SCRIPT } from "./motion-env";
import Opening from "./Opening";
import "./lokta.css";
import Framed from "../shared/Framed";

// Great Vibes: the names (Latin only; a name in Devanagari falls back to Tiro with its own size and line height).
// Cormorant Garamond: English body text. Tiro Devanagari Hindi: all Nepali text.
const vibes = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-vibes", display: "swap", preload: false });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-cormorant", display: "swap", preload: false });
const tiro = Tiro_Devanagari_Hindi({ subsets: ["devanagari", "latin"], weight: "400", variable: "--font-tiro", display: "swap", preload: false });

const has = (b?: Bilingual) => !!b && (!!b.en.trim() || !!b.ne.trim());
const DEVANAGARI = /[ऀ-ॿ]/;
const DIYOS = 9;

// The card shows the names in gold script, in both languages, as on the printed card. Nepali only when there is
// no other name (a draft in the editor).
function Name({ name }: { name: Bilingual }) {
  const text = name.en.trim() || name.ne;
  const ne = DEVANAGARI.test(text);
  return (
    <span className={ne ? "lkp-nm lkp-nm-ne" : "lkp-nm"} lang={ne ? "ne" : "en"} style={nameFit(text, text, GREAT_VIBES)}>
      {text}
    </span>
  );
}

// preview: the editor and the design picker show the card static: no window, no scroll lock, no motion.
export default function Lokta({ wedding, preview = false }: { wedding: Wedding; preview?: boolean }) {
  const { couple, city, venue, mapUrl, events, story, info, photos, groomParents, brideParents, families } = wedding;
  const contacts = wedding.contacts ?? [];
  const d = dateParts(wedding);
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const hasMap = mapUrl.startsWith("https://");
  const alt = `${couple.first.en} and ${couple.second.en}`;
  const place = [venue, city].filter(Boolean).join(", ");

  return (
    <div data-tpl="lokta" data-lang="ne" className={`lkp-page ${vibes.variable} ${cormorant.variable} ${tiro.variable}`} suppressHydrationWarning>
      {/* Before paint, JS only: marks the page as motion-armed (data-lkm) and closed (data-lk). No JS, no hidden states. */}
      {!preview && <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />}
      {!preview && <Opening first={couple.first} second={couple.second} />}
      {!preview && <LoktaMotion />}
      <LangToggle initial="ne" />
      <div className="lkp-w">
        <main className="lkp">
          {/* The card: one carved window frame, as printed. */}
          <div className="lkp-card">
            <i className="lkp-side lkp-side-l" aria-hidden="true" />
            <i className="lkp-side lkp-side-r" aria-hidden="true" />
            <div className="lkp-pillar lkp-pillar-l" aria-hidden="true">
              <Pic name="pillar-slim" />
            </div>
            <div className="lkp-pillar lkp-pillar-r" aria-hidden="true">
              <Pic name="pillar-slim" />
            </div>

            <div className="lkp-top" aria-hidden="true">
              <i className="lkp-beam" />
              <div className="lkp-bracket lkp-bracket-l">
                <Pic name="bracket-sm" />
              </div>
              <div className="lkp-bracket lkp-bracket-r">
                <Pic name="bracket-sm" />
              </div>
              <Roof />
              <div className="lkp-strand lkp-strand-l">
                <Pic name="strand" />
              </div>
              <div className="lkp-strand lkp-strand-r">
                <Pic name="strand" />
              </div>
              <div className="lkp-hang lkp-hang-l">
                <Pic name="bell-sm" />
              </div>
              <div className="lkp-hang lkp-hang-r">
                <Pic name="bell-sm" />
              </div>
              <div className="lkp-lamp">
                <i className="lkp-lampglow" />
                <Pic name="lamp" eager />
                <span className="lkp-lampflame">
                  <Pic name="lamp-flame" />
                </span>
              </div>
            </div>

            <div className="lkp-text">
              <div className="lkp-lotus">
                <Pic name="lotus-sm" />
              </div>
              <p className="lkp-shubh lkp-gold" lang="ne">
                शुभ विवाह
              </p>
              <p className="lkp-invite lkp-in">
                <T en="We cordially invite your gracious presence on the auspicious occasion of our wedding" ne="विवाहको पावन अवसरमा यहाँको गरिमामय उपस्थितिको हार्दिक निमन्त्रणा गर्दछौं" />
              </p>

              <h1 className="lkp-names" aria-label={alt}>
                <Name name={couple.first} />
                <span className="lkp-ampline">
                  <Flourish side="l" />
                  <span className="lkp-amp">&amp;</span>
                  <Flourish side="r" />
                </span>
                <Name name={couple.second} />
              </h1>

              {(has(groomParents) || has(brideParents)) && (
                <div className="lkp-parents">
                  {has(groomParents) && groomParents && (
                    <p className="lkp-st">
                      <T en={`Son of ${groomParents.en || groomParents.ne}`} ne={groomParents.ne ? `सुपुत्र: ${groomParents.ne}` : ""} />
                    </p>
                  )}
                  {has(brideParents) && brideParents && (
                    <p className="lkp-st">
                      <T en={`Daughter of ${brideParents.en || brideParents.ne}`} ne={brideParents.ne ? `सुपुत्री: ${brideParents.ne}` : ""} />
                    </p>
                  )}
                </div>
              )}

              {(d.ok || d.raw || place || d.time) && (
                <div className="lkp-when">
                  {d.ok ? (
                    <p className="lkp-st" data-tour="date">
                      <T
                        en={`Wedding: ${d.weekday.en}, ${Number(d.day.en)} ${d.month.en} ${d.year.en}`}
                        ne={`शुभ विवाह: ${d.weekday.ne}, ${d.bs.ne || `${d.month.ne} ${d.day.ne}, ${d.year.ne}`}`}
                      />
                    </p>
                  ) : (
                    d.raw && (
                      <p className="lkp-st" data-tour="date">
                        {d.raw}
                      </p>
                    )
                  )}
                  {place && (
                    <p className="lkp-st lkp-place">
                      <T en={`Venue: ${place}`} ne={`स्थान: ${place}`} />
                    </p>
                  )}
                  {d.time && (
                    <p className="lkp-st lkp-time">
                      <T en={`Time: ${d.time.en} onwards`} ne={`समय: ${d.time.ne} देखि`} />
                    </p>
                  )}
                </div>
              )}

              {has(families) && families && (
                <p className="lkp-families lkp-st">
                  <T en={`With regards: ${families.en || families.ne}`} ne={families.ne ? `स्वागतकर्ता: ${families.ne}` : ""} />
                </p>
              )}
            </div>

            <div className="lkp-sill" aria-hidden="true">
              <div className="lkp-diyos">
                {Array.from({ length: DIYOS }, (_, i) => {
                  const mid = (DIYOS - 1) / 2;
                  return (
                    <span key={i} className={i === mid ? "lkp-diyo lkp-diyo-mid" : "lkp-diyo"} style={{ "--k": Math.abs(i - mid) } as CSSProperties}>
                      <i className="lkp-halo" />
                      <Pic name="diyo-unlit" />
                      <span className="lkp-diyoflame">
                        <Pic name="diyo-flame" />
                      </span>
                      {i < DIYOS - 1 && <Pic name="flower" className="lkp-bloom" />}
                    </span>
                  );
                })}
              </div>
              <i className="lkp-board" />
              <i className="lkp-stud lkp-stud-1" />
              <i className="lkp-stud lkp-stud-2" />
              <i className="lkp-stud lkp-stud-3" />
              <div className="lkp-corner lkp-corner-l">
                <Pic name="corner-sm" />
              </div>
              <div className="lkp-corner lkp-corner-r">
                <Pic name="corner-sm" />
              </div>
            </div>
          </div>

          {/* Below the card. Every section is left out when it has nothing to show. */}
          <div className="lkp-more">
            <div className="lkp-swag lkp-rv" aria-hidden="true">
              <Pic name="marigold-sm" />
            </div>

            {events.length > 0 && (
              <section className="lkp-section" aria-labelledby="lkp-events" data-tour="events">
                <Heading id="lkp-events" {...WORDS.ceremonies} />
                <ol className="lkp-events">
                  {events.map((e) => (
                    <li key={e.id} className="lkp-panel lkp-event lkp-rv">
                      <h3 className="lkp-gold">{e.name}</h3>
                      {e.time && <p className="lkp-event-time">{e.time}</p>}
                      {e.venue && <p>{e.venue}</p>}
                      {e.dressCode && (
                        <p className="lkp-event-dress">
                          <T {...WORDS.dress} />: {e.dressCode}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {cover && (
              <section className="lkp-section" aria-label={alt}>
                <div className="lkp-cover lkp-rv">
                  <Framed photo={cover}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload; sized by width/height so nothing shifts */}
                    <img src={cover.url} width={cover.width} height={cover.height} alt={alt} loading="lazy" decoding="async" />
                  </Framed>
                </div>
              </section>
            )}

            {gallery.length > 0 && (
              <section className="lkp-section" aria-labelledby="lkp-gallery">
                <Heading id="lkp-gallery" {...WORDS.gallery} />
                <div className="lkp-gallery">
                  <Gallery photos={gallery} label={`${alt}, photograph`} />
                </div>
              </section>
            )}

            {(story.en || story.ne) && (
              <section className="lkp-section" aria-labelledby="lkp-story">
                <Heading id="lkp-story" {...WORDS.story} />
                <p className="lkp-prose lkp-rv">
                  <T en={story.en} ne={story.ne} />
                </p>
              </section>
            )}

            {(place || hasMap || info.title || info.body) && (
              <section className="lkp-section" aria-labelledby="lkp-venue" data-tour="where">
                <Heading id="lkp-venue" {...WORDS.venue} />
                {venue && <p className="lkp-venue-name lkp-rv">{venue}</p>}
                {city && <p className="lkp-prose lkp-rv">{city}</p>}
                {hasMap && (
                  <a className="lkp-button lkp-rv" href={mapUrl}>
                    <T {...WORDS.maps} />
                  </a>
                )}
                {(info.title || info.body) && (
                  <div className="lkp-info lkp-rv">
                    {info.title && <h3 className="lkp-gold">{info.title}</h3>}
                    {info.body && <p>{info.body}</p>}
                  </div>
                )}
              </section>
            )}

            {(has(families) || contacts.length > 0) && (
              <section className="lkp-section lkp-regards" aria-label="Regards">
                <p className="lkp-prose lkp-rv">
                  <T en="With warm regards and best compliments" ne="हार्दिक शुभकामनासहित" />
                </p>
                {has(families) && families && (
                  <p className="lkp-venue-name lkp-rv">
                    <T en={families.en || families.ne} ne={families.ne} />
                  </p>
                )}
                {contacts.length > 0 && (
                  <ul className="lkp-contacts lkp-rv" aria-label="Contacts">
                    {contacts.map((c, i) => {
                      const tel = telHref(c.phone);
                      const wa = whatsappHref(c.phone);
                      return (
                        <li key={`${c.phone}-${i}`}>
                          {c.name && <span className="lkp-contact-name">{c.name}</span>}
                          {tel ? (
                            <a className="lkp-contact-phone" href={tel}>
                              {c.phone}
                            </a>
                          ) : (
                            <span className="lkp-contact-phone">{c.phone}</span>
                          )}
                          {wa && (
                            <a className="lkp-wa" href={wa} aria-label={`WhatsApp ${c.name || c.phone}`} rel="noopener">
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

            <section className="lkp-section lkp-rsvp" aria-labelledby="lkp-rsvp">
              <Heading id="lkp-rsvp" en="Will you join us?" ne="तपाईं आउनुहुन्छ?" />
              <button type="button" className="lkp-button lkp-rv" disabled>
                <T en="RSVP opens soon" ne="जवाफ पठाउने सुविधा चाँडै" />
              </button>
            </section>

            <div className="lkp-end lkp-rv" aria-hidden="true">
              <Pic name="kalash-sm" />
            </div>
          </div>
        </main>
        <p className="lkp-made">Made with Nimto</p>
      </div>
    </div>
  );
}

function Heading({ id, en, ne }: { id: string; en: string; ne: string }) {
  return (
    <div className="lkp-heading lkp-rv">
      <h2 id={id} className="lkp-gold">
        <T en={en} ne={ne} />
      </h2>
      <i className="lkp-rule" aria-hidden="true" />
    </div>
  );
}
