import { Hind, Yatra_One } from "next/font/google";
import type { Wedding } from "@/lib/wedding";
import CardOpen from "./CardOpen";
import Petals from "./Petals";
import Window from "./Window";
import Gallery from "../shared/Gallery";
import LangToggle from "../shared/lang";
import { nameFit, YATRA_ONE } from "../shared/name-fit";
import T from "../shared/T";
import { dateParts, WORDS } from "../shared/date";
import "../shared/shared.css";
import "./dabu.css";
import Framed from "../shared/Framed";

// Only this template's fonts and weights; they load only when this template renders.
// Yatra One: a sturdy, chiselled display face with real Devanagari, like carved wood. Hind for reading.
const yatra = Yatra_One({
  subsets: ["latin", "devanagari"],
  weight: "400",
  variable: "--font-yatra",
  preload: false,
});
const hind = Hind({
  subsets: ["latin", "devanagari"],
  weight: ["400", "600"],
  variable: "--font-hind",
  preload: false,
});

// Section title, in the chosen script.
function Heading({ id, w }: { id: string; w: { en: string; ne: string } }) {
  return (
    <h2 id={id}>
      <T en={w.en} ne={w.ne} />
    </h2>
  );
}

export default function Dabu({ wedding }: { wedding: Wedding }) {
  const { couple, city, venue, mapUrl, events, story, info, photos } = wedding;
  const namesNe = `${couple.first.ne} ${WORDS.and.ne} ${couple.second.ne}`;
  const namesEn = `${couple.first.en} & ${couple.second.en}`;
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];
  const d = dateParts(wedding);

  return (
    <main className={`db ${yatra.variable} ${hind.variable}`} data-tpl="dabu" data-lang="en">
      <LangToggle />
      <CardOpen names={namesNe} />

      <header className="db-hero">
        <div className="db-beam" aria-hidden="true" />
        <Petals />
        <div className="db-wrap">
          <p className="db-blessing">
            <T en="With the blessings of our families" ne="शुभ विवाह" />
          </p>
          <h1 style={nameFit(namesEn, namesNe, YATRA_ONE)}>
            <T en={namesEn} ne={namesNe} />
          </h1>
          <div className="db-orn" aria-hidden="true" />
          {d.ok ? (
            <div className="db-lockup" data-tour="date">
              <span>
                <T en={d.weekday.en} ne={d.weekday.ne} />
              </span>
              <span className="db-lockup-mid">
                <T en={`${d.day.en} ${d.month.en} ${d.year.en}`} ne={`${d.day.ne} ${d.month.ne} ${d.year.ne}`} />
              </span>
              {d.time && (
                <span>
                  <T en={d.time.en} ne={d.time.ne} />
                </span>
              )}
            </div>
          ) : (
            <p className="db-lockup-mid">{d.raw}</p>
          )}
          <p className="db-bs">
            <T en={d.bs.en} ne={d.bs.ne} />
          </p>
          <p className="db-where">
            {venue}, {city}
          </p>
        </div>
      </header>

      {cover && (
        <section className="db-cover" aria-label={namesEn}>
          <Window photo>
            <Framed photo={cover}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover.url} alt={`${namesEn}, together`} width={cover.width} height={cover.height} />
            </Framed>
          </Window>
        </section>
      )}

      <section className="db-section db-events-section" aria-labelledby="db-events" data-tour="events">
        <Heading id="db-events" w={WORDS.ceremonies} />
        <ol className="db-events">
          {events.map((e) => (
            <li key={e.id}>
              <Window>
                <h3>{e.name}</h3>
                <p className="db-time">{e.time}</p>
                <p>{e.venue}</p>
                <p>
                  <strong>
                    <T en={`${WORDS.dress.en}:`} ne={`${WORDS.dress.ne}:`} />
                  </strong>{" "}
                  {e.dressCode}
                </p>
              </Window>
            </li>
          ))}
        </ol>
      </section>

      {gallery.length > 0 && (
        <section className="db-section db-gallery" aria-labelledby="db-gallery">
          <Heading id="db-gallery" w={WORDS.gallery} />
          <div className="db-gallery-grid">
            <Gallery photos={gallery} label={`Photo of ${namesEn}`} />
          </div>
        </section>
      )}

      <section className="db-section db-story" aria-labelledby="db-story">
        <Heading id="db-story" w={WORDS.story} />
        <div className="db-story-text">
          <p>
            <T en={story.en} ne={story.ne} />
          </p>
        </div>
      </section>

      <section className="db-section db-venue" aria-labelledby="db-venue" data-tour="where">
        <div className="db-wrap">
          <svg className="db-pin" viewBox="0 0 32 40" aria-hidden="true" focusable="false">
            <path d="M16 1C8 1 2 7 2 15c0 10 14 24 14 24s14-14 14-24C30 7 24 1 16 1Z" fill="#d4a43a" />
            <circle cx="16" cy="15" r="6" fill="#6f2815" />
          </svg>
          <Heading id="db-venue" w={WORDS.venue} />
          <p className="db-venue-name">{venue}</p>
          <p>{city}</p>
          {mapUrl.startsWith("https://") && (
            <a className="db-map" href={mapUrl}>
              <T en={WORDS.maps.en} ne={WORDS.maps.ne} />
            </a>
          )}
          <div className="db-info">
            <h3>{info.title}</h3>
            <p>{info.body}</p>
          </div>
        </div>
      </section>

      <footer className="db-footer">Made with Nimto</footer>
    </main>
  );
}
