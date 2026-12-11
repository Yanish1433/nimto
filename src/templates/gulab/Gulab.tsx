import { Amita, Italiana, Mukta, Pinyon_Script } from "next/font/google";
import type { Wedding } from "@/lib/wedding";
import { CardCap, CoverFrame, CrestArt, GulabDefs, PinArt, RibbonArt, SprayArt, SwashArt } from "./Art";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import { nameFit, PINYON } from "../shared/name-fit";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import "../shared/shared.css";
import "./gulab.css";
import Framed from "../shared/Framed";

// Fonts, chosen for this template only (they load only when it renders):
// Pinyon Script: copperplate engraving script for the names, close to a printed invitation.
// Italiana: fine high-contrast capitals for labels and headings.
// Mukta: a clear body face with real Devanagari, so Nepali text sits in the same weight as the English.
// Amita: a calligraphic Devanagari with a Latin set, for Nepali names and headings (Pinyon has no Devanagari).
const pinyon = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-pinyon", preload: false });
const italiana = Italiana({ subsets: ["latin"], weight: "400", variable: "--font-italiana", preload: false });
const mukta = Mukta({ subsets: ["latin", "devanagari"], weight: ["400", "600"], variable: "--font-mukta", preload: false });
const amita = Amita({ subsets: ["latin", "devanagari"], weight: ["400", "700"], variable: "--font-amita", preload: false });

export default function Gulab({ wedding }: { wedding: Wedding }) {
  const { couple, city, venue, mapUrl, events, story, info, photos } = wedding;
  const d = dateParts(wedding);
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const hasMap = mapUrl.startsWith("https://");

  return (
    <main data-tpl="gulab" data-lang="en" className={`gl ${pinyon.variable} ${italiana.variable} ${mukta.variable} ${amita.variable}`}>
      <GulabDefs />
      <LangToggle />

      {/* Hero card */}
      <header className="gl-hero">
        <RibbonArt className="gl-ribbon gl-ribbon-tl" />
        <RibbonArt className="gl-ribbon gl-ribbon-br" />
        <div className="gl-card">
          <CardCap position="top" />
          <div className="gl-card-body">
            <p className="gl-kicker">
              <T en="Together with their families" ne="परिवारसहित शुभ विवाहमा हार्दिक निम्तो" />
            </p>
            <h1 className="gl-names">
              <span className="gl-name" style={nameFit(couple.first.en, couple.first.ne, PINYON)}>
                <T en={couple.first.en} ne={couple.first.ne} />
              </span>
              <span className="gl-and">
                <i />
                <T {...WORDS.and} />
                <i />
              </span>
              <span className="gl-name" style={nameFit(couple.second.en, couple.second.ne, PINYON)}>
                <T en={couple.second.en} ne={couple.second.ne} />
              </span>
            </h1>
            <SwashArt className="gl-swash" />

            {d.ok ? (
              <div className="gl-band" data-tour="date" role="group" aria-label={wedding.date.ad}>
                <p className="gl-band-day">
                  <T {...d.weekday} />
                </p>
                <p className="gl-band-num">
                  <T {...d.day} />
                </p>
                <p className="gl-band-month">
                  <T {...d.month} /> <T {...d.year} />
                </p>
              </div>
            ) : (
              <p className="gl-band-plain">{d.raw}</p>
            )}
            <p className="gl-bs">
              <T {...d.bs} />
            </p>
            {d.time && (
              <p className="gl-time">
                <T en={`At ${d.time.en}`} ne={d.time.ne} />
              </p>
            )}

            <div className="gl-venue">
              <PinArt className="gl-pin" />
              <p className="gl-venue-name">{venue}</p>
              <p className="gl-venue-city">{city}</p>
              {hasMap && (
                <a className="gl-maplink" href={mapUrl}>
                  <T {...WORDS.maps} />
                </a>
              )}
            </div>
          </div>
          <CardCap position="bottom" />
          <SprayArt className="gl-spray gl-spray-tr" />
          <SprayArt className="gl-spray gl-spray-bl" />
        </div>
      </header>

      {/* Couple photo, in the template's own arch. Hidden with no cover, so there is never an empty frame. */}
      {cover && (
        <section className="gl-section gl-cover-section" aria-label={`${couple.first.en} and ${couple.second.en}`}>
          <div className="gl-cover">
            <CoverFrame />
            <Framed photo={cover}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already compressed on upload; sized by width/height so nothing shifts */}
              <img className="gl-cover-img" src={cover.url} width={cover.width} height={cover.height} alt={`${couple.first.en} and ${couple.second.en}`} decoding="async" />
            </Framed>
          </div>
        </section>
      )}

      {events.length > 0 && (
        <section className="gl-section" aria-labelledby="gl-events" data-tour="events">
          <Heading id="gl-events" {...WORDS.ceremonies} />
          <ol className="gl-events">
            {events.map((e) => (
              <li key={e.id} className="gl-event">
                <h3>{e.name}</h3>
                <p className="gl-event-time">{e.time}</p>
                <p>{e.venue}</p>
                {e.dressCode && (
                  <p className="gl-event-dress">
                    <span>
                      <T {...WORDS.dress} />
                    </span>
                    {e.dressCode}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="gl-section" aria-labelledby="gl-gallery">
          <Heading id="gl-gallery" {...WORDS.gallery} />
          <div className="gl-gallery">
            <Gallery photos={gallery} label={`${couple.first.en} and ${couple.second.en}, photograph`} />
          </div>
        </section>
      )}

      {(story.en || story.ne) && (
        <section className="gl-section" aria-labelledby="gl-story">
          <Heading id="gl-story" {...WORDS.story} />
          <div className="gl-panel gl-story">
            <p>
              <T en={story.en} ne={story.ne} />
            </p>
          </div>
        </section>
      )}

      <section className="gl-section" aria-labelledby="gl-venue" data-tour="where">
        <Heading id="gl-venue" {...WORDS.venue} />
        <div className="gl-panel gl-where">
          <PinArt className="gl-pin" />
          <p className="gl-venue-name">{venue}</p>
          <p className="gl-venue-city">{city}</p>
          {hasMap && (
            <a className="gl-button" href={mapUrl}>
              <T {...WORDS.maps} />
            </a>
          )}
          {(info.title || info.body) && (
            <div className="gl-info">
              {info.title && <h3>{info.title}</h3>}
              {info.body && <p>{info.body}</p>}
            </div>
          )}
        </div>
      </section>

      <footer className="gl-footer">
        <CrestArt className="gl-crest-small gl-crest-light" />
        <p>Made with Nimto</p>
      </footer>
    </main>
  );
}

function Heading({ id, en, ne }: { id: string; en: string; ne: string }) {
  return (
    <div className="gl-heading">
      <h2 id={id}>
        <T en={en} ne={ne} />
      </h2>
      <SwashArt className="gl-swash gl-swash-light" />
    </div>
  );
}
