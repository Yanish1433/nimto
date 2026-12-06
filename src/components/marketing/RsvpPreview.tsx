"use client";

import { useState } from "react";

type Ceremony = { id: string; name: string; time: string };
type Answer = "yes" | "no" | undefined;

// A working preview of RSVP per ceremony: the guest's card on the left, the couple's count on the right.
// One invented guest family answers; nothing is sent anywhere.
export default function RsvpPreview({ ceremonies, family, size }: { ceremonies: Ceremony[]; family: string; size: number }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});

  const answer = (id: string, value: Answer) => setAnswers((a) => ({ ...a, [id]: a[id] === value ? undefined : value }));

  return (
    <div className="mk-rsvp">
      <div className="mk-rsvp__guest">
        <p className="mk-rsvp__label">Preview: what the {family} family will see</p>
        <ul className="mk-rsvp__list">
          {ceremonies.map((c) => (
            <li key={c.id} className="mk-rsvp__row">
              <div>
                <p className="mk-rsvp__name">{c.name}</p>
                <p className="mk-rsvp__time">{c.time}</p>
              </div>
              <div className="mk-rsvp__answers" role="group" aria-label={`Coming to the ${c.name}?`}>
                <button
                  type="button"
                  className="mk-rsvp__btn nm-focus"
                  data-kind="yes"
                  aria-pressed={answers[c.id] === "yes"}
                  onClick={() => answer(c.id, "yes")}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className="mk-rsvp__btn nm-focus"
                  data-kind="no"
                  aria-pressed={answers[c.id] === "no"}
                  onClick={() => answer(c.id, "no")}
                >
                  No
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="mk-rsvp__couple">
        <p className="mk-rsvp__label">What you will see</p>
        <ul className="mk-rsvp__counts" aria-live="polite">
          {ceremonies.map((c) => {
            const a = answers[c.id];
            const coming = a === "yes" ? size : 0;
            return (
              <li key={c.id} className="mk-rsvp__count">
                <span className="mk-rsvp__num" key={`${c.id}-${coming}`} data-bump={a === "yes" || undefined}>
                  {coming}
                </span>
                <span>
                  coming to the {c.name}
                  <span className="mk-rsvp__state">{a === undefined ? "Not replied yet" : a === "yes" ? "Replied yes" : "Replied no"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
