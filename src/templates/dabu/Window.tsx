import type { ReactNode } from "react";

// One carved Newari window (ankhijhyal): a stepped toran-like top, a latticed wooden frame
// and a sill. The lattice lives in the frame only; the text sits on the plain pane.
export default function Window({ children }: { children: ReactNode }) {
  return (
    <div className="db-window">
      <svg className="db-toran" viewBox="0 0 240 44" aria-hidden="true" focusable="false">
        <path
          fill="#4A2C1D"
          d="M0 44V34h20v-8h24v-8h30v-8h26V4h40v6h26v8h30v8h24v8h20v10z"
        />
        <path fill="#9C3D25" d="M0 38h240v6H0z" />
        <g fill="#D4A43A">
          <circle cx="10" cy="29" r="2" />
          <circle cx="32" cy="21" r="2" />
          <circle cx="59" cy="13" r="2" />
          <circle cx="87" cy="7" r="2" />
          <circle cx="120" cy="7" r="3" />
          <circle cx="153" cy="7" r="2" />
          <circle cx="181" cy="13" r="2" />
          <circle cx="208" cy="21" r="2" />
          <circle cx="230" cy="29" r="2" />
        </g>
      </svg>
      <div className="db-frame">
        <div className="db-pane">{children}</div>
      </div>
      <div className="db-sill" aria-hidden="true" />
    </div>
  );
}
