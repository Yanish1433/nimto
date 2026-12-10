// Shared by the Mithila opening and the Mithila motion. No React, no DOM at import time, so it is testable in node.
// Copied from Lokta on purpose: its own storage key and data attributes, so one design never silences another.

/** sessionStorage flag: the card paints itself once per browser session. */
export const OPENED_KEY = "mithila-opened";
/** Fired on window once the opening is gone (painted or skipped): the intro and the scroll scenes can start. */
export const DONE_EVENT = "mithila:opened";
/** From the tap to the finished card, in ms. The delays in mithila.css and Mithila.tsx fit inside it. */
export const PAINT_MS = 2800;

/**
 * Runs in the page before paint (inline, first child of the root). It only runs with JS, so the page never
 * hides anything without JS. It sets:
 *   data-mtm: the motion is armed (hidden start states apply). Absent for reduced motion and without JS.
 *   data-mt: "closed" (blank sheet and brush) or "ready" (second visit in this session: intro only).
 * sessionStorage can throw (Safari private mode, sandboxed iframes): the card then paints.
 */
export const INIT_SCRIPT = `(function(){try{var r=document.currentScript.parentElement;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;var o=false;try{o=!!sessionStorage.getItem(${JSON.stringify(OPENED_KEY)})}catch(e){}r.setAttribute("data-mtm","");r.setAttribute("data-mt",o?"ready":"closed")}catch(e){}})()`;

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
    /* private mode or a sandboxed frame: the card may paint again, nothing breaks */
  }
}

/** The rule the inline script applies in the browser, written down once and tested. */
export function shouldPlayOpening(o: { preview?: boolean; reducedMotion: boolean; opened: boolean }): boolean {
  return !o.preview && !o.reducedMotion && !o.opened;
}

/**
 * The finished card must never wait on a slow network. With the animation library in hand, play; without it, take
 * the motion's hidden start states away and show the card as it is. Returns whether the motion played.
 */
export function showFront<L>(root: { removeAttribute: (name: string) => void }, lib: L | null, play: (lib: L) => void): boolean {
  if (lib) play(lib);
  else root.removeAttribute("data-mtm");
  return !!lib;
}
