// Shared by the Paubha opening and the Paubha motion. No React, no DOM at import time, so it is testable in node.
// Copied from Mithila on purpose: its own storage key and data attributes, so one design never silences another.

/** sessionStorage flag: the scroll unrolls once per browser session. */
export const OPENED_KEY = "paubha-opened";
/** Fired on window once the opening is gone (unrolled or skipped): the scroll scenes can start. */
export const DONE_EVENT = "paubha:opened";
/** From the tap to the finished card, in ms. The delays in paubha.css and Art.tsx fit inside it. */
export const PAINT_MS = 2800;
/** How long the lower rod takes to roll down the first screen, in ms. */
export const ROLL_MS = 1600;

/**
 * Runs in the page before paint (inline, first child of the root). It only runs with JS, so the page never
 * hides anything without JS. It sets:
 *   data-pbm: the motion is armed (hidden start states apply). Absent for reduced motion and without JS.
 *   data-pb: "closed" (the scroll is rolled up) or "ready" (second visit in this session: scroll motion only).
 * sessionStorage can throw (Safari private mode, sandboxed iframes): the scroll then unrolls.
 */
export const INIT_SCRIPT = `(function(){try{var r=document.currentScript.parentElement;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;var o=false;try{o=!!sessionStorage.getItem(${JSON.stringify(OPENED_KEY)})}catch(e){}r.setAttribute("data-pbm","");r.setAttribute("data-pb",o?"ready":"closed")}catch(e){}})()`;

type Store = Pick<Storage, "getItem" | "setItem">;

export function wasOpened(store?: Store | null): boolean {
  try {
    return !!(store ?? sessionStorage).getItem(OPENED_KEY);
  } catch {
    return false;
  }
}

export function markOpened(store?: Store | null): void {
  try {
    (store ?? sessionStorage).setItem(OPENED_KEY, "1");
  } catch {
    /* private mode or a sandboxed frame: the scroll may unroll again, nothing breaks */
  }
}

/** The rule the inline script applies in the browser, written down once and tested. */
export function shouldPlayOpening(o: { preview?: boolean; reducedMotion: boolean; opened: boolean }): boolean {
  return !o.preview && !o.reducedMotion && !o.opened;
}

/** How far the scroll is unrolled (0 to 1) t ms after the tap. Eases in and out. */
export function rollAt(t: number): number {
  const x = Math.min(1, Math.max(0, t / ROLL_MS));
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}

/**
 * The finished card must never wait on a slow network. With the animation library in hand, play; without it, take
 * the motion's hidden start states away and show the card as it is. Returns whether the motion played.
 */
export function showFront<L>(root: { removeAttribute: (name: string) => void }, lib: L | null, play: (lib: L) => void): boolean {
  if (lib) play(lib);
  else root.removeAttribute("data-pbm");
  return !!lib;
}
