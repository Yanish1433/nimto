import { Hind, Laila } from "next/font/google";
import type { Wedding } from "@/lib/wedding";
import CardOpen from "./CardOpen";
import Petals from "./Petals";
import Window from "./Window";
import "./dabu.css";

// Only this template's fonts and weights; they load only when this template renders.
const laila = Laila({
  subsets: ["latin", "devanagari"],
  weight: ["600", "700"],
  variable: "--font-laila",
  preload: false,
});
const hind = Hind({
  subsets: ["latin", "devanagari"],
  weight: ["400", "600"],
  variable: "--font-hind",
  preload: false,
});

export default function Dabu({ wedding }: { wedding: Wedding }) {
  const { couple, date, city, venue, mapUrl, events, story, info } = wedding;
  const namesNe = `${couple.first.ne} र ${couple.second.ne}`;

  return (
    <main className={`db ${laila.variable} ${hind.variable}`}>
      <CardOpen names={namesNe} />

      <header className="db-hero">
        <div className="db-beam" aria-hidden="true" />
        <Petals />
        <div className="db-wrap">
          <p lang="ne" className="db-blessing">
            शुभ विवाह
          </p>
          <h1 lang="ne">{namesNe}</h1>
          <p className="db-names-en">
            {couple.first.en} &amp; {couple.second.en}
          </p>
          <p className="db-date">
            {date.ad}
            <br />
            <span lang="ne">{date.bs}</span>
          </p>
          <p>
            {venue}, {city}
            <br />
            {mapUrl.startsWith("https://") && <a href={mapUrl}>Open in maps</a>}
          </p>
        </div>
      </header>

      <section className="db-section" aria-labelledby="db-events">
        <h2 id="db-events">Ceremonies</h2>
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

      <div className="db-wrap">
        <section className="db-section db-story" aria-labelledby="db-story">
          <h2 id="db-story">Our story</h2>
          <p>{story.en}</p>
          <p lang="ne">{story.ne}</p>
        </section>

        <div className="db-divider" aria-hidden="true" />

        <section className="db-section db-info" aria-labelledby="db-info">
          <h2 id="db-info">Good to know</h2>
          <h3>{info.title}</h3>
          <p>{info.body}</p>
        </section>

        <div className="db-divider" aria-hidden="true" />

        <section className="db-section db-rsvp" aria-labelledby="db-rsvp">
          <h2 id="db-rsvp">Will you join us?</h2>
          <button type="button" disabled>
            RSVP opens soon
          </button>
        </section>
      </div>
    </main>
  );
}
