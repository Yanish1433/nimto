"use client";

import { useState } from "react";
import DeviceFrame from "@/components/ui/DeviceFrame";
import Screenshot from "@/components/ui/Screenshot";

export type Sample = {
  key: string;
  /** Button label, e.g. "Sindoor, free". */
  label: string;
  shot: string;
  alt: string;
  url: string;
  host: string;
};

// A phone that shows one of the live sample weddings; two buttons switch the design.
export default function SampleSwitcher({ samples }: { samples: Sample[] }) {
  const [current, setCurrent] = useState(0);
  const sample = samples[current];

  return (
    <div className="mk-switch">
      <div className="mk-switch__controls">
        <div className="mk-switch__buttons" role="group" aria-label="Sample design">
          {samples.map((s, i) => (
            <button
              key={s.key}
              type="button"
              className="mk-switch__btn nm-focus"
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <a href={sample.url} className="nm-btn nm-btn--secondary mk-switch__live">
          Open {sample.host}
        </a>
      </div>
      <DeviceFrame kind="phone" className="mk-switch__phone">
        {samples.map((s, i) => (
          <div key={s.key} className="mk-switch__screen" data-active={i === current || undefined}>
            <Screenshot src={s.shot} alt={i === current ? s.alt : ""} width={390} height={844} />
          </div>
        ))}
      </DeviceFrame>
    </div>
  );
}
