import type { ReactNode } from "react";

// One carved Newari window (ankhijhyal), drawn in three parts:
// 1. a cusped torana tympanum over a lintel that runs past the frame and tapers to carved ends,
// 2. a wooden frame with a latticed "eye" screen band above the opening,
// 3. a sill that also runs past the frame, with a row of corbel teeth.
// The text sits on the flat pane only. Colours: wood #4A2C1D, brick #9C3D25, gold #D4A43A (decoration).
const WOOD = "#4A2C1D";
const BRICK = "#9C3D25";
const GOLD = "#D4A43A";

// photo: the pane holds the couple's picture edge to edge instead of text, in the same frame.
export default function Window({ children, photo = false }: { children: ReactNode; photo?: boolean }) {
  return (
    <div className={photo ? "db-window db-window-photo" : "db-window"}>
      <svg className="db-lintel" viewBox="0 0 324 76" aria-hidden="true" focusable="false">
        {/* tympanum: wood arch, brick field, gold cusps and a fan of rays */}
        <path d="M62 50A100 44 0 0 1 262 50Z" fill={WOOD} />
        <path d="M76 50A86 34 0 0 1 248 50Z" fill={BRICK} stroke={GOLD} strokeWidth="1.5" />
        <g stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" fill="none">
          <path d="M162 50V22M162 50L136 26M162 50L188 26M162 50L116 36M162 50L208 36" />
          <path d="M100 50a10 10 0 0 1 20 0M120 50a10 10 0 0 1 20 0M140 50a10 10 0 0 1 20 0M160 50a10 10 0 0 1 20 0M180 50a10 10 0 0 1 20 0M200 50a10 10 0 0 1 20 0" />
        </g>
        <path d="M162 0l5 7-5 7-5-7z" fill={GOLD} />
        {/* lintel: runs to the edges and tapers to carved points */}
        <path d="M0 59Q8 52 18 50H306Q316 52 324 59Q316 66 306 68H18Q8 66 0 59Z" fill={WOOD} />
        <path d="M22 56H302V62H22Z" fill={BRICK} />
        <g fill={GOLD}>
          {[40, 64, 88, 112, 136, 162, 188, 212, 236, 260, 284].map((x) => (
            <circle key={x} cx={x} cy="59" r="1.8" />
          ))}
        </g>
        {/* struts under the lintel */}
        <path d="M12 68H38Q16 70 12 76Z" fill={WOOD} />
        <path d="M312 68H286Q308 70 312 76Z" fill={WOOD} />
      </svg>
      <div className="db-frame">
        <div className="db-eyes" aria-hidden="true" />
        <div className="db-pane">{children}</div>
      </div>
      <svg className="db-sill" viewBox="0 0 324 22" aria-hidden="true" focusable="false">
        <path d="M0 8Q8 3 18 3H306Q316 3 324 8Q316 13 306 13H18Q8 13 0 8Z" fill={WOOD} />
        <path d="M22 6H302V10H22Z" fill={BRICK} />
        <g fill={BRICK}>
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={30 + i * 24} y="13" width="12" height="7" />
          ))}
        </g>
        <path d="M30 20H294" stroke={GOLD} strokeWidth="1.5" />
      </svg>
    </div>
  );
}
