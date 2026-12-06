"use client";

import { useState } from "react";

// Decorative intro: it plays and removes itself in CSS. Tapping anywhere skips it.
export default function CardOpen({ names }: { names: string }) {
  const [skipped, setSkipped] = useState(false);
  return (
    <div
      className="sd-card"
      aria-hidden="true"
      data-skipped={skipped ? "" : undefined}
      onClick={() => setSkipped(true)}
    >
      <div className="sd-inside">
        <p lang="ne" className="sd-card-names">
          {names}
        </p>
      </div>
      <div className="sd-door sd-door-l" lang="ne">
        शुभ
      </div>
      <div className="sd-door sd-door-r" lang="ne">
        विवाह
      </div>
    </div>
  );
}
