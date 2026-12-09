// Shared by the Mangal opening and the Mangal motion. No React, no DOM at import time, so it is testable in node.

/** Optional shehnai loop. Set to "/templates/mangal/shehnai.mp3" once a royalty-free file is added. With null: no audio, no button. */
export const SHEHNAI_SRC: string | null = null;

/** sessionStorage flag: the doors play once per browser session. */
export const OPENED_KEY = "mangal-opened";
/** Fired on window once the opening is gone (opened or skipped), so the card-front intro can start. */
export const DONE_EVENT = "mangal:opened";

/**
 * Runs in the page before paint (inline, first child of the root). It only runs with JS, so the page never
 * hides anything without JS. It sets:
 *   data-mgm: the motion is armed (hidden start states apply). Absent for reduced motion and without JS.
 *   data-mg: "closed" (play the doors) or "ready" (second visit in this session: card intro only).
 * sessionStorage can throw (Safari private mode, sandboxed iframes): the doors then play.
 */
export const INIT_SCRIPT = `(function(){try{var r=document.currentScript.parentElement;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;var o=false;try{o=!!sessionStorage.getItem(${JSON.stringify(OPENED_KEY)})}catch(e){}r.setAttribute("data-mgm","");r.setAttribute("data-mg",o?"ready":"closed")}catch(e){}})()`;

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
    /* private mode or a sandboxed frame: the doors may play again, nothing breaks */
  }
}

/**
 * Whether the doors should play: not in the editor preview, not for reduced motion, not on a second visit.
 * The inline script applies the same rule in the browser; this is the one place the rule is written down and tested.
 */
export function shouldPlayOpening(o: { preview?: boolean; reducedMotion: boolean; opened: boolean }): boolean {
  return !o.preview && !o.reducedMotion && !o.opened;
}

/**
 * What the open tap does, in an order that matters: the audio must start synchronously inside the tap (iOS blocks
 * it after any await), so it is first. Nothing here awaits.
 */
export function openCard(steps: { playAudio?: () => void; save?: () => void; onOpen?: () => void }): void {
  steps.playAudio?.();
  steps.save?.();
  steps.onOpen?.();
}

// ---- shehnai (module singleton, so the tap handler and the corner button share one element)

let shehnai: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

export function onShehnaiChange(f: () => void): () => void {
  listeners.add(f);
  return () => void listeners.delete(f);
}
export function shehnaiPlaying(): boolean {
  return !!shehnai && !shehnai.paused && !shehnai.muted;
}
/** Call inside the tap handler, before any await. Does nothing without SHEHNAI_SRC. */
export function startShehnai(): void {
  if (!SHEHNAI_SRC || typeof Audio === "undefined") return;
  if (!shehnai) {
    shehnai = new Audio(SHEHNAI_SRC);
    shehnai.loop = true;
    shehnai.volume = 0.6;
  }
  shehnai.muted = false;
  void shehnai.play().then(notify, notify);
}
export function toggleShehnai(): void {
  if (!shehnai) return;
  if (shehnai.paused) {
    shehnai.muted = false;
    void shehnai.play().then(notify, notify);
  } else {
    shehnai.muted = !shehnai.muted;
    notify();
  }
}
export function pauseShehnai(): void {
  shehnai?.pause();
  notify();
}
