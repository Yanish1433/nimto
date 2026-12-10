import type { CSSProperties } from "react";
import { longestRun } from "../shared/name-fit";

// Decorative intro that plays and removes itself in CSS. Tapping skips it, with no JavaScript:
// the card is a label for a visually hidden checkbox, and `#sd-skip:checked + .sd-card` hides it.
export default function CardOpen({ names }: { names: string }) {
  return (
    <>
      <input id="sd-skip" className="sd-skip" type="checkbox" tabIndex={-1} aria-hidden="true" />
      <label htmlFor="sd-skip" className="sd-card" aria-hidden="true">
        <span className="sd-inside">
          <span lang="ne" className="sd-card-names" style={{ "--len-ne": longestRun(names) } as CSSProperties}>
            {names}
          </span>
        </span>
        <span className="sd-door sd-door-l" lang="ne">
          शुभ
        </span>
        <span className="sd-door sd-door-r" lang="ne">
          विवाह
        </span>
      </label>
    </>
  );
}
