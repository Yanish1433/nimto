import type { ReactNode } from "react";
import "./ui.css";

type Props = {
  name: ReactNode;
  time?: ReactNode;
  venue?: ReactNode;
  /** A labelled extra line, e.g. the dress code. */
  note?: { label: string; text: ReactNode };
  /** Anything under the details: RSVP buttons, a count. */
  children?: ReactNode;
  /** Heading level of the ceremony name. */
  level?: 3 | 4;
  className?: string;
};

/** One ceremony: its name, when, where and one note. Colours and fonts come from the --nm-* tokens. */
export default function EventCard({ name, time, venue, note, children, level = 3, className = "" }: Props) {
  const H = level === 3 ? "h3" : "h4";
  return (
    <article className={`nm-event ${className}`}>
      <H className="nm-event__name">{name}</H>
      {(time || venue) && (
        <p className="nm-event__meta">
          {time}
          {time && venue && <span aria-hidden="true"> · </span>}
          {venue}
        </p>
      )}
      {note && (
        <p className="nm-event__note">
          <span className="nm-event__label">{note.label}: </span>
          {note.text}
        </p>
      )}
      {children}
    </article>
  );
}
