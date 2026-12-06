"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { prefersReducedMotion } from "./reduced-motion";
import "./motion.css";

export type Bilingual = { en?: string; ne?: string };

export type EnvelopeColors = {
  /** The envelope paper. Default: the page accent (--nm-accent). */
  envelope?: string;
  /** The card inside. Default: --nm-surface. */
  card?: string;
  /** Text on the card. Default: --nm-ink. */
  ink?: string;
  /** The names on the card. Default: --nm-accent. */
  names?: string;
  /** The dotted border along the card's top. Default: --nm-decor. */
  decor?: string;
  /** The wax seal and its text. */
  seal?: string;
  sealInk?: string;
};

type Props = {
  /** Line above the names, e.g. { ne: "शुभ विवाह" }. */
  greeting?: Bilingual;
  /** The names on the card: ne set large, en under it. */
  names: Bilingual;
  /** Up to two short lines under the names (a date, a date in BS). */
  details?: Bilingual;
  /** One or two characters pressed into the seal. */
  seal?: string;
  colors?: EnvelopeColors;
  /** "view": opens when half of it scrolls into view. "load": opens right after load. */
  trigger?: "view" | "load";
  /** Label of a button that closes and opens it again; no button when left out. */
  replayLabel?: string;
  /** Duration of the opening in ms (plan 6.3: about 1200). */
  duration?: number;
  className?: string;
};

/**
 * An envelope that opens and lifts a card out. Server-rendered open, so without script, or under reduced
 * motion, the card simply shows. A tap on it while it is closed or opening skips to the open card.
 * The state lives in data attributes, set by the effect, so the server and first client render agree.
 */
export default function EnvelopeOpen({
  greeting,
  names,
  details,
  seal,
  colors = {},
  trigger = "view",
  replayLabel,
  duration,
  className = "",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const set = (state: "open" | "closed", animate: boolean) => {
    const el = ref.current;
    if (!el) return;
    el.dataset.state = state;
    if (animate) el.dataset.animate = "";
    else delete el.dataset.animate;
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const open = () => set("open", true);
    set("closed", false);
    if (replayRef.current) replayRef.current.hidden = false;

    if (trigger === "load" || typeof IntersectionObserver === "undefined") {
      timer.current = window.setTimeout(open, 400);
      return () => window.clearTimeout(timer.current);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          timer.current = window.setTimeout(open, 150);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer.current);
    };
  }, [trigger]);

  const skip = () => {
    window.clearTimeout(timer.current);
    set("open", false);
  };

  const replay = () => {
    window.clearTimeout(timer.current);
    set("closed", false);
    // Two frames so the closed state paints before the transition starts.
    requestAnimationFrame(() => requestAnimationFrame(() => set("open", true)));
  };

  const style = {
    ...(colors.envelope && { "--env-color": colors.envelope }),
    ...(colors.card && { "--env-card": colors.card }),
    ...(colors.ink && { "--env-ink": colors.ink }),
    ...(colors.names && { "--env-names": colors.names }),
    ...(colors.decor && { "--env-decor": colors.decor }),
    ...(colors.seal && { "--env-seal": colors.seal }),
    ...(colors.sealInk && { "--env-seal-ink": colors.sealInk }),
    ...(duration && { "--env-dur": `${duration}ms` }),
  } as CSSProperties;

  return (
    <div ref={ref} className={`nm-env ${className}`} data-state="open" style={style}>
      <div className="nm-env__stage" onClick={skip}>
        <div className="nm-env__back" aria-hidden="true" />
        <div className="nm-env__flap" aria-hidden="true" />
        <div className="nm-env__card">
          {(greeting?.ne || greeting?.en) && (
            <p className="nm-env__greeting" lang={greeting.ne ? "ne" : "en"}>
              {greeting.ne ?? greeting.en}
            </p>
          )}
          {names.ne && (
            <p className="nm-env__names" lang="ne">
              {names.ne}
            </p>
          )}
          {names.en && <p className="nm-env__names-en">{names.en}</p>}
          {(details?.en || details?.ne) && (
            <p className="nm-env__details">
              {details.en}
              {details.en && details.ne && <br />}
              {details.ne && <span lang="ne">{details.ne}</span>}
            </p>
          )}
        </div>
        <div className="nm-env__pocket" aria-hidden="true" />
        {seal && (
          <span className="nm-env__seal" aria-hidden="true" lang="ne">
            {seal}
          </span>
        )}
      </div>
      {replayLabel && (
        <button ref={replayRef} type="button" className="nm-env__replay nm-link" onClick={replay} hidden>
          {replayLabel}
        </button>
      )}
    </div>
  );
}
