import type { CSSProperties, ReactNode } from "react";
import { Alex_Brush, Cinzel, Cormorant_Garamond, Tiro_Devanagari_Hindi } from "next/font/google";
import { appUrl } from "../../lib/site";
import type { Wedding } from "@/lib/wedding";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import { ALEX_BRUSH, nameFit } from "../shared/name-fit";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import { ChameliDefs, Cluster, HeartRule, MapTile, Spray, Sprig } from "./ChameliArt";
import "../shared/shared.css";
import "./chameli.css";
import Framed from "../shared/Framed";

// Only this template's fonts and weights; they load only when it renders. Alex Brush has no Devanagari, so
// Nepali falls through to Tiro Devanagari Hindi in the stack (chameli.css).
const script = Alex_Brush({ subsets: ["latin"], weight: "400", variable: "--ch-script", display: "swap", preload: false });
const caps = Cinzel({ subsets: ["latin"], weight: ["500", "600"], variable: "--ch-caps", display: "swap", preload: false });
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--ch-serif", display: "swap", preload: false });
const deva = Tiro_Devanagari_Hindi({ subsets: ["devanagari", "latin"], weight: "400", variable: "--ch-deva", display: "swap", preload: false });

function Sheet({ id, title, children, className = "", tour }: { id: string; title: { en: string; ne: string }; children: ReactNode; className?: string; tour?: string }) {
  return (
    <section className={`ch-sheet ch-section ${className}`} aria-labelledby={id} data-tour={tour}>
      <div className="ch-frame" aria-hidden="true" />
      <h2 id={id} className="ch-title">
        <T {...title} />
      </h2>
      <HeartRule className="ch-title-rule" />
      {children}
    </section>
  );
}

export default function Chameli({ wedding }: { wedding: Wedding }) {
  const { couple, city, venue, mapUrl, events, story, info, photos } = wedding;
  const d = dateParts(wedding);
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const names = `${couple.first.en} and ${couple.second.en}`;
  const mapOk = mapUrl.startsWith("https://");

  return (
    <main className={`ch ${script.variable} ${caps.variable} ${serif.variable} ${deva.variable}`} data-tpl="chameli" data-lang="en">
      <ChameliDefs />
      <LangToggle />

      {/* Hero card */}
      <header className="ch-sheet ch-hero">
        <div className="ch-frame" aria-hidden="true" />
        <Spray className="ch-spray ch-spray--tl" />
        <Spray className="ch-spray ch-spray--br" />
        <Sprig className="ch-sprig ch-sprig--tr" />
        <Sprig className="ch-sprig ch-sprig--bl" />

        <p className="ch-quote">
          <T en="Two hearts, one journey, a lifetime of love…" ne="दुई मन, एउटै यात्रा, जीवनभरको माया…" />
          <HeartRule />
        </p>

        <div className="ch-hero-body">
          <p className="ch-kicker">
            <T en="Together with their families" ne="आफ्ना परिवारसहित" />
          </p>
          <h1 className="ch-names" aria-label={names}>
            <span className="ch-name" style={nameFit(couple.first.en, couple.first.ne, ALEX_BRUSH)}>
              <T en={couple.first.en} ne={couple.first.ne} />
            </span>
            <span className="ch-and" aria-hidden="true">
              <i />
              <T {...WORDS.and} />
              <i />
            </span>
            <span className="ch-name" style={nameFit(couple.second.en, couple.second.ne, ALEX_BRUSH)}>
              <T en={couple.second.en} ne={couple.second.ne} />
            </span>
          </h1>
          <p className="ch-invite">
            <T en="cordially invite you to their wedding celebration" ne="तपाईंलाई उहाँहरूको विवाह समारोहमा हार्दिक निमन्त्रणा गर्दछन्" />
          </p>

          {d.ok ? (
            <div className={`ch-date${d.time ? "" : " ch-date--two"}`} data-tour="date">
              <div className="ch-d-side">
                <span>
                  <T {...d.weekday} />
                </span>
              </div>
              <div className="ch-d-mid">
                <span className="ch-d-month">
                  <T {...d.month} />
                </span>
                <span className="ch-d-day">
                  <T {...d.day} />
                </span>
                <span className="ch-d-year">
                  <T {...d.year} />
                </span>
              </div>
              {d.time && (
                <div className="ch-d-side">
                  <span>
                    <T en={`at ${d.time.en}`} ne={d.time.ne} />
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="ch-date-raw">{d.raw}</p>
          )}
          {d.bs.en && (
            <p className="ch-bs">
              <T {...d.bs} />
            </p>
          )}

          <div className="ch-venue">
            <p className="ch-label">
              <T {...WORDS.venue} />
            </p>
            <p className="ch-venue-name">{venue}</p>
            <p>{city}</p>
            {mapOk && (
              <p>
                <a href={mapUrl}>
                  <T {...WORDS.maps} />
                </a>
              </p>
            )}
          </div>

          <HeartRule className="ch-close-rule" />
          <p className="ch-closing">
            <T en="We look forward to your presence and blessings." ne="तपाईंको उपस्थिति र आशीर्वादको प्रतीक्षामा।" />
          </p>
        </div>
      </header>

      {/* Couple photo, in a gold-framed arch */}
      {cover && (
        <section className="ch-sheet ch-section ch-couple" aria-label={names}>
          <div className="ch-frame" aria-hidden="true" />
          <figure className="ch-arch">
            <div className="ch-arch-outer">
              <div className="ch-arch-inner">
                <Framed photo={cover}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload */}
                  <img src={cover.url} alt={names} width={cover.width} height={cover.height} decoding="async" />
                </Framed>
              </div>
            </div>
            <Cluster className="ch-cluster ch-cluster--l" />
            <Cluster className="ch-cluster ch-cluster--r" />
            <figcaption className="ch-caption">
              <T
                en={`${couple.first.en} and ${couple.second.en}`}
                ne={`${couple.first.ne} र ${couple.second.ne}`}
                style={nameFit(`${couple.first.en} and ${couple.second.en}`, `${couple.first.ne} र ${couple.second.ne}`, ALEX_BRUSH)}
              />
            </figcaption>
          </figure>
        </section>
      )}

      {/* Ceremonies */}
      {events.length > 0 && (
        <Sheet id="ch-events" title={WORDS.ceremonies} tour="events">
          <ol className="ch-events" style={{ "--ch-cols": Math.min(events.length, 3) } as CSSProperties}>
            {events.map((e) => (
              <li key={e.id} className="ch-event">
                <h3>{e.name}</h3>
                <p className="ch-event-time">{e.time}</p>
                <p>{e.venue}</p>
                {e.dressCode && (
                  <p className="ch-event-dress">
                    <span className="ch-label">
                      <T {...WORDS.dress} />
                    </span>
                    {e.dressCode}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Sheet>
      )}

      {/* Gallery */}
      {gallery.length > 0 && (
        <Sheet id="ch-gallery" title={WORDS.gallery} className="ch-gallery">
          <Gallery photos={gallery} label={`Photo of ${names}`} />
        </Sheet>
      )}

      {/* Story */}
      {(story.en || story.ne) && (
        <Sheet id="ch-story" title={WORDS.story} className="ch-story">
          <p className="ch-story-text">
            <T en={story.en} ne={story.ne} />
          </p>
        </Sheet>
      )}

      {/* Venue and map */}
      <Sheet id="ch-where" title={WORDS.venue} className="ch-where" tour="where">
        <div className="ch-where-grid">
          <MapTile />
          <div className="ch-where-text">
            <p className="ch-venue-name">{venue}</p>
            <p>{city}</p>
            {mapOk && (
              <p>
                <a className="ch-btn" href={mapUrl}>
                  <T {...WORDS.maps} />
                </a>
              </p>
            )}
            {(info.title || info.body) && (
              <>
                <h3>{info.title}</h3>
                <p>{info.body}</p>
              </>
            )}
          </div>
        </div>
      </Sheet>

      <footer className="ch-foot">
        <p>
          <span className="tp-en">
            Made with <a href={appUrl()}>Nimto</a>
          </span>
          <span className="tp-ne" lang="ne">
            <a href={appUrl()}>Nimto</a> बाट बनाइएको
          </span>
        </p>
      </footer>
    </main>
  );
}
