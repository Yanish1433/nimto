import { Cormorant_Garamond, Parisienne, Tiro_Devanagari_Hindi } from "next/font/google";
import type { CSSProperties } from "react";
import type { Bilingual, Wedding } from "@/lib/wedding";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import "../shared/shared.css";
import { ArchLines, Pic } from "./Art";
import MangalMotion from "./MangalMotion";
import { INIT_SCRIPT } from "./motion-env";
import Opening from "./Opening";
import { clockBoth, clockOf, longestRun, ordinal, telHref, whatsappHref, widestRun } from "./text";
import "./mangal.css";

// Fonts, for this template only:
// Parisienne: the names (Latin only; Nepali names fall back to Tiro, which has its own size and line height).
// Cormorant Garamond: body text, two weights.
// Tiro Devanagari Hindi: all Nepali text. It loads by unicode-range, so it is not preloaded.
const parisienne = Parisienne({ subsets: ["latin"], weight: "400", variable: "--font-parisienne", display: "swap" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-cormorant", display: "swap" });
const tiro = Tiro_Devanagari_Hindi({ subsets: ["devanagari", "latin"], weight: "400", variable: "--font-tiro", display: "swap", preload: false });

const has = (b?: { en: string; ne: string }) => !!b && (!!b.en.trim() || !!b.ne.trim());

// For mangal.css: the size of a name's longest word, as a width in em (Latin) and a letter count (Nepali).
const nameFit = (n: Bilingual) => ({ "--w-en": widestRun(n.en), "--len-ne": longestRun(n.ne ?? "") }) as CSSProperties;

// preview: the editor and the design picker show the card static: no doors, no scroll lock, no motion.
export default function Mangal({ wedding, preview = false }: { wedding: Wedding; preview?: boolean }) {
  const { couple, city, venue, mapUrl, events, story, info, photos, groomParents, brideParents, families } = wedding;
  const contacts = wedding.contacts ?? [];
  const d = dateParts(wedding);
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const hasMap = mapUrl.startsWith("https://");
  const alt = `${couple.first.en} and ${couple.second.en}`;
  const place = [venue, city].filter(Boolean).join(", ");

  // "Subha Vivaha: 11:30 AM onwards": one line for each ceremony that has a clock time, at most three.
  const times = events.flatMap((e) => {
    const c = clockOf(e.time);
    return c ? [{ id: e.id, name: e.name, at: clockBoth(c) }] : [];
  }).slice(0, 3);

  return (
    <div data-tpl="mangal" data-lang="en" className={`mg-page ${parisienne.variable} ${cormorant.variable} ${tiro.variable}`} suppressHydrationWarning>
      {/* Before paint, JS only: marks the page as motion-armed (data-mgm) and closed (data-mg). No JS, no hidden states. */}
      {!preview && <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />}
      {!preview && <Opening first={couple.first} second={couple.second} />}
      {!preview && <MangalMotion />}
      <LangToggle />
      <div className="mgw">
        <main className="mg">
          <Pic name="corner" cqw={30} eager className="mg-corner mg-c-tl" />
          <Pic name="corner" cqw={30} eager className="mg-corner mg-c-tr" />
          <Pic name="corner" cqw={30} className="mg-corner mg-c-bl" />
          <Pic name="corner" cqw={30} className="mg-corner mg-c-br" />
          <div className="mg-strand mg-s-l" aria-hidden="true" />
          <div className="mg-strand mg-s-r" aria-hidden="true" />

          {/* The card front. Its art loads at once. */}
          <div className="mg-top">
            <ArchLines />
            <span className="mg-glow" aria-hidden="true">
              <i />
            </span>
            <i className="mg-flame mg-f-l" aria-hidden="true" />
            <i className="mg-flame mg-f-r" aria-hidden="true" />
            <Pic name="bell" cqw={6.2} eager className="mg-bell mg-b-l" />
            <Pic name="bell" cqw={6.2} eager className="mg-bell mg-b-r" />
            <Pic name="peacock" cqw={12.5} eager className="mg-peacock mg-p-l" />
            <Pic name="peacock" cqw={12.5} eager className="mg-peacock mg-p-r" />
            <Pic name="mountains" cqw={25} eager className="mg-mtn mg-m-l" />
            <Pic name="mountains" cqw={25} eager className="mg-mtn mg-m-r" />
            <Pic name="kalash" cqw={15} eager className="mg-kalash" />
            <Pic name="diyo-stand" cqw={7} eager className="mg-stand mg-st-l" />
            <Pic name="diyo-stand" cqw={7} eager className="mg-stand mg-st-r" />
            <Pic name="ganesh" cqw={31} eager priority alt="Lord Ganesh" className="mg-ganesh" />
          </div>

          <p className="mg-shree mg-gold" lang="ne">
            श्री गणेशाय नमः
          </p>
          <p className="mg-shubh mg-gold" lang="ne">
            शुभ विवाह
          </p>
          <p className="mg-line mg-in">
            <T en="With the divine blessings of Lord Shiva & Goddess Parvati" ne="भगवान शिव र देवी पार्वतीको दिव्य आशीर्वादले" />
          </p>
          <div className="mg-rule mg-in" aria-hidden="true">
            <i>❖</i>
          </div>
          <p className="mg-line mg-in">
            <T en="You are cordially invited to celebrate the holy matrimony of" ne="पवित्र विवाह उत्सवमा सहभागी हुन हार्दिक निमन्त्रणा छ" />
          </p>

          <h1 className="mg-names mg-gold" aria-label={alt}>
            <span className="mg-spray mg-sp-l">
              <Pic name="spray" cqw={24} />
            </span>
            <span className="mg-spray mg-sp-r">
              <Pic name="spray" cqw={24} />
            </span>
            <span className="mg-nm" style={nameFit(couple.first)}>
              <T en={couple.first.en} ne={couple.first.ne} />
            </span>
            <span className="mg-nm mg-amp">&amp;</span>
            <span className="mg-nm" style={nameFit(couple.second)}>
              <T en={couple.second.en} ne={couple.second.ne} />
            </span>
          </h1>

          {(has(groomParents) || has(brideParents)) && (
            <div className="mg-plaque">
              <Pic name="plaque" cqw={88} className="mg-plaque-art" />
              <p>
                {has(groomParents) && groomParents && (
                  <T en={`Son of ${groomParents.en || groomParents.ne}`} ne={groomParents.ne ? `${groomParents.ne} का सुपुत्र` : ""} />
                )}
                {has(groomParents) && has(brideParents) && (
                  <>
                    <br />
                    &amp;
                    <br />
                  </>
                )}
                {has(brideParents) && brideParents && (
                  <T en={`Daughter of ${brideParents.en || brideParents.ne}`} ne={brideParents.ne ? `${brideParents.ne} की सुपुत्री` : ""} />
                )}
              </p>
            </div>
          )}

          {d.ok ? (
            <p className="mg-date mg-gold mg-st" data-tour="date">
              <T
                en={`On ${d.weekday.en}, ${ordinal(Number(d.day.en))} ${d.month.en}, ${d.year.en}`}
                ne={`${d.weekday.ne}, ${d.month.ne} ${d.day.ne}, ${d.year.ne}`}
              />
            </p>
          ) : (
            d.raw && (
              <p className="mg-date mg-gold mg-st" data-tour="date">
                {d.raw}
              </p>
            )
          )}
          {(d.bs.en || d.bs.ne) && (
            <p className="mg-line mg-bs mg-st">
              <T {...d.bs} />
            </p>
          )}
          {times.length > 0 && (
            <div className="mg-times">
              {times.map((t) => (
                <p key={t.id} className="mg-line mg-st">
                  {t.name}: <T en={`${t.at.en} onwards`} ne={`${t.at.ne} देखि`} />
                </p>
              ))}
            </div>
          )}
          {place && (
            <p className="mg-line mg-venue-line mg-st">
              <T en={`At: ${place}`} ne={`स्थान: ${place}`} />
            </p>
          )}
          <div className="mg-rule" aria-hidden="true">
            <i>❖</i>
          </div>

          {/* The card continues: same frame, one long page. Every section is left out when it has nothing to show. */}
          {events.length > 0 && (
            <section className="mg-section" aria-labelledby="mg-events" data-tour="events">
              <Heading id="mg-events" {...WORDS.ceremonies} />
              <ol className="mg-events">
                {events.map((e) => (
                  <li key={e.id} className="mg-evi">
                    <i className="mg-thr" aria-hidden="true" />
                    <div className="mg-event">
                      <h3 className="mg-gold">{e.name}</h3>
                      {e.time && <p className="mg-event-time">{e.time}</p>}
                      {e.venue && <p>{e.venue}</p>}
                      {e.dressCode && (
                        <p className="mg-event-dress">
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
            <section className="mg-section" aria-label={alt}>
              <div className="mg-cover">
                <div className="mg-ph">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload; sized by width/height so nothing shifts */}
                  <img src={cover.url} width={cover.width} height={cover.height} alt={alt} loading="lazy" decoding="async" />
                </div>
              </div>
            </section>
          )}

          {gallery.length > 0 && (
            <section className="mg-section" aria-labelledby="mg-gallery">
              <Heading id="mg-gallery" {...WORDS.gallery} />
              <div className="mg-gallery">
                <Gallery photos={gallery} label={`${alt}, photograph`} />
              </div>
            </section>
          )}

          {(story.en || story.ne) && (
            <section className="mg-section" aria-labelledby="mg-story">
              <Heading id="mg-story" {...WORDS.story} />
              <p className="mg-prose mg-rv">
                <T en={story.en} ne={story.ne} />
              </p>
            </section>
          )}

          {(place || hasMap || info.title || info.body) && (
            <section className="mg-section" aria-labelledby="mg-venue" data-tour="where">
              <Heading id="mg-venue" {...WORDS.venue} />
              {venue && <p className="mg-venue-name mg-rv">{venue}</p>}
              {city && <p className="mg-line mg-rv">{city}</p>}
              {hasMap && (
                <a className="mg-button mg-rv" href={mapUrl}>
                  <T {...WORDS.maps} />
                </a>
              )}
              {(info.title || info.body) && (
                <div className="mg-info mg-rv">
                  {info.title && <h3 className="mg-gold">{info.title}</h3>}
                  {info.body && <p>{info.body}</p>}
                </div>
              )}
            </section>
          )}

          {(has(families) || contacts.length > 0) && (
            <section className="mg-section mg-regards" aria-label="Regards">
              <p className="mg-line mg-rv">
                <T en="With Warm Regards & Best Compliments:" ne="हार्दिक शुभकामनासहित:" />
              </p>
              {has(families) && families && (
                <p className="mg-line mg-families mg-rv">
                  <T en={families.en} ne={families.ne} />
                </p>
              )}
              {contacts.length > 0 && (
                <ul className="mg-contacts mg-rv" aria-label="Contacts">
                  {contacts.map((c, i) => {
                    const tel = telHref(c.phone);
                    const wa = whatsappHref(c.phone);
                    return (
                      <li key={`${c.phone}-${i}`}>
                        {c.name && <span className="mg-contact-name">{c.name}</span>}
                        {tel ? (
                          <a className="mg-contact-phone" href={tel}>
                            {c.phone}
                          </a>
                        ) : (
                          <span className="mg-contact-phone">{c.phone}</span>
                        )}
                        {wa && (
                          <a className="mg-wa" href={wa} aria-label={`WhatsApp ${c.name || c.phone}`} rel="noopener">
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

          <div className="mg-end" aria-hidden="true">
            <i className="mg-halo mg-h-l" />
            <i className="mg-halo mg-h-r" />
            <div className="mg-petals">
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i} className="mg-petal" style={{ "--i": i } as CSSProperties} />
              ))}
            </div>
            <Pic name="diyo" cqw={9} className="mg-diyo mg-d-l" />
            <Pic name="diyo" cqw={9} className="mg-diyo mg-d-r" />
          </div>
        </main>
        <p className="mg-made">Made with Nimto</p>
      </div>
    </div>
  );
}

function Heading({ id, en, ne }: { id: string; en: string; ne: string }) {
  return (
    <div className="mg-heading mg-rv">
      <h2 id={id} className="mg-gold">
        <T en={en} ne={ne} />
      </h2>
      <div className="mg-rule" aria-hidden="true">
        <i>❖</i>
      </div>
    </div>
  );
}
