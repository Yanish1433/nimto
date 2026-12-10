import type { CSSProperties } from "react";
import { longestRun } from "../shared/name-fit";

// Carved wooden shutters that swing open (CSS 3D, 1.2 s) and reveal the names, then fade away.
// Tapping skips it with no JavaScript: the shutters are a label for a visually hidden checkbox.
export default function CardOpen({ names }: { names: string }) {
  return (
    <>
      <input id="db-skip" className="db-skip" type="checkbox" tabIndex={-1} aria-hidden="true" />
      <label htmlFor="db-skip" className="db-card" aria-hidden="true">
        <span lang="ne" className="db-card-names" style={{ "--len-ne": longestRun(names) } as CSSProperties}>
          {names}
        </span>
        <span className="db-shutter db-shutter-l" />
        <span className="db-shutter db-shutter-r" />
      </label>
    </>
  );
}
