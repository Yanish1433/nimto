import { Martel, Rozha_One } from "next/font/google";
import type { CSSProperties } from "react";
import type { Wedding } from "@/lib/wedding";
import { longestRun } from "../shared/name-fit";
import CardOpen from "./CardOpen";
import "./sindoor.css";

// Only this template's fonts and weights; imported on the wedding route only.
const rozha = Rozha_One({
  subsets: ["latin", "devanagari"],
  weight: "400",
  variable: "--font-rozha",
  preload: false,
});
const martel = Martel({
  subsets: ["latin", "devanagari"],
  weight: ["400", "700"],
  variable: "--font-martel",
  preload: false,
});

export default function Sindoor({ wedding }: { wedding: Wedding }) {
  const { couple, date, city, venue, mapUrl, events, story, info } = wedding;
  const namesNe = `${couple.first.ne} र ${couple.second.ne}`;

  return (
    <main className={`sd ${rozha.variable} ${martel.variable}`}>
      <CardOpen names={namesNe} />

      <header className="sd-hero">
        <div className="sd-garland" aria-hidden="true" />
        <div className="sd-wrap">
          <p lang="ne" className="sd-blessing">
            शुभ विवाह
          </p>
          <h1 lang="ne" style={{ "--len-ne": longestRun(namesNe) } as CSSProperties}>
            <span className="sd-fit">{namesNe}</span>
          </h1>
          <p className="sd-names-en">
            {couple.first.en} &amp; {couple.second.en}
          </p>
          <p className="sd-date">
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

      <div className="sd-wrap">
        <section className="sd-section" aria-labelledby="sd-events">
          <h2 id="sd-events">Ceremonies</h2>
          <ol className="sd-events">
            {events.map((e) => (
              <li key={e.id} className="sd-event">
                <h3>{e.name}</h3>
                <p>{e.time}</p>
                <p>{e.venue}</p>
                <p>
                  <strong>Dress code:</strong> {e.dressCode}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="sd-section sd-story" aria-labelledby="sd-story">
          <h2 id="sd-story">Our story</h2>
          <p>{story.en}</p>
          <p lang="ne">{story.ne}</p>
        </section>

        <section className="sd-section sd-info" aria-labelledby="sd-info">
          <h2 id="sd-info">Good to know</h2>
          <h3>{info.title}</h3>
          <p>{info.body}</p>
        </section>

        <section className="sd-section sd-rsvp" aria-labelledby="sd-rsvp">
          <h2 id="sd-rsvp">Will you join us?</h2>
          <button type="button" disabled>
            RSVP opens soon
          </button>
        </section>
      </div>
    </main>
  );
}
