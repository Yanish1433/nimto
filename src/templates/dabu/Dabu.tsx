import { Hind, Yatra_One } from "next/font/google";
import type { Wedding } from "@/lib/wedding";
import CardOpen from "./CardOpen";
import Gallery from "./Gallery";
import Petals from "./Petals";
import Window from "./Window";
import "./dabu.css";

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

// Section title in English with the Nepali under it.
function Heading({ id, en, ne }: { id: string; en: string; ne: string }) {
  return (
    <h2 id={id}>
      {en}
      <span lang="ne" className="db-h2-ne">
        {ne}
      </span>
    </h2>
  );
}

export default function Dabu({ wedding }: { wedding: Wedding }) {
  const { couple, date, city, venue, mapUrl, events, story, info, photos } = wedding;
  const namesNe = `${couple.first.ne} र ${couple.second.ne}`;
  const namesEn = `${couple.first.en} & ${couple.second.en}`;
  const cover = photos?.cover ?? null;
  const gallery = photos?.gallery ?? [];

  return (
    <main className={`db ${yatra.variable} ${hind.variable}`}>
      <CardOpen names={namesNe} />

      <header className="db-hero">
        <div className="db-beam" aria-hidden="true" />
        <Petals />
        <div className="db-wrap">
          <p lang="ne" className="db-blessing">
            शुभ विवाह
          </p>
          <h1>
            <span lang="ne" className="db-names-ne">
              {namesNe}
            </span>
            <span className="db-names-en">{namesEn}</span>
          </h1>
          <div className="db-orn" aria-hidden="true" />
          <p className="db-date">
            <span className="db-date-ad">{date.ad}</span>
            <span lang="ne" className="db-date-bs">
              {date.bs}
            </span>
          </p>
          <p className="db-where">
            {venue}, {city}
          </p>
        </div>
      </header>

      {cover && (
        <section className="db-cover" aria-label={namesEn}>
          <Window photo>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover.url} alt={`${namesEn}, together`} width={cover.width} height={cover.height} />
          </Window>
        </section>
      )}

      <section className="db-section db-events-section" aria-labelledby="db-events">
        <Heading id="db-events" en="Ceremonies" ne="समारोहहरू" />
        <ol className="db-events">
          {events.map((e) => (
            <li key={e.id}>
              <Window>
                <h3>{e.name}</h3>
                <p className="db-time">{e.time}</p>
                <p>{e.venue}</p>
                <p>
                  <strong>Dress code:</strong> {e.dressCode}
                </p>
              </Window>
            </li>
          ))}
        </ol>
      </section>

      {gallery.length > 0 && (
        <section className="db-section db-gallery" aria-labelledby="db-gallery">
          <Heading id="db-gallery" en="Gallery" ne="तस्बिरहरू" />
          <div className="db-gallery-grid">
            <Gallery photos={gallery} alt={namesEn} labels={{ open: "Open photo", close: "Close", prev: "Previous photo", next: "Next photo" }} />
          </div>
        </section>
      )}

      <section className="db-section db-story" aria-labelledby="db-story">
        <Heading id="db-story" en="Our story" ne="हाम्रो कथा" />
        <div className="db-story-cols">
          <p>{story.en}</p>
          <p lang="ne">{story.ne}</p>
        </div>
      </section>

      <section className="db-section db-venue" aria-labelledby="db-venue">
        <div className="db-wrap">
          <svg className="db-pin" viewBox="0 0 32 40" aria-hidden="true" focusable="false">
            <path d="M16 1C8 1 2 7 2 15c0 10 14 24 14 24s14-14 14-24C30 7 24 1 16 1Z" fill="#d4a43a" />
            <circle cx="16" cy="15" r="6" fill="#6f2815" />
          </svg>
          <Heading id="db-venue" en="Venue" ne="स्थान" />
          <p className="db-venue-name">{venue}</p>
          <p>{city}</p>
          {mapUrl.startsWith("https://") && (
            <a className="db-map" href={mapUrl}>
              Open in maps
              <span lang="ne">नक्सामा हेर्नुहोस्</span>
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
