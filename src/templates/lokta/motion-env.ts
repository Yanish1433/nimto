// Shared by the Lokta opening and the Lokta motion. No React, no DOM at import time, so it is testable in node.
// Copied from Mangal on purpose: its own storage key and data attributes, so one design never silences the other.

/** Optional temple bell. Set to "/templates/lokta/bell.mp3" once a royalty-free file is added. With null: no audio, no button. */
export const BELL_SRC: string | null = null;

/** sessionStorage flag: the lattice window plays once per browser session. */
export const OPENED_KEY = "lokta-opened";
/** Fired on window while the lattice is still shut, just before it clears, so the card builds underneath it. */
export const INTRO_EVENT = "lokta:intro";
/** Fired on window once the opening is gone (opened or skipped): the scroll scenes can start. */
export const DONE_EVENT = "lokta:opened";

/**
 * Runs in the page before paint (inline, first child of the root). It only runs with JS, so the page never
 * hides anything without JS. It sets:
 *   data-lkm: the motion is armed (hidden start states apply). Absent for reduced motion and without JS.
 *   data-lk: "closed" (show the window) or "ready" (second visit in this session: card intro only).
 * sessionStorage can throw (Safari private mode, sandboxed iframes): the window then plays.
 */
export const INIT_SCRIPT = `(function(){try{var r=document.currentScript.parentElement;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;var o=false;try{o=!!sessionStorage.getItem(${JSON.stringify(OPENED_KEY)})}catch(e){}r.setAttribute("data-lkm","");r.setAttribute("data-lk",o?"ready":"closed")}catch(e){}})()`;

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
    /* private mode or a sandboxed frame: the window may play again, nothing breaks */
  }
}

/** The rule the inline script applies in the browser, written down once and tested. */
export function shouldPlayOpening(o: { preview?: boolean; reducedMotion: boolean; opened: boolean }): boolean {
  return !o.preview && !o.reducedMotion && !o.opened;
}

/**
 * What the tap does, in an order that matters: the audio must start synchronously inside the tap (iOS blocks it
 * after any await), so it is first. Nothing here awaits.
 */
export function openCard(steps: { playAudio?: () => void; save?: () => void; onOpen?: () => void }): void {
  steps.playAudio?.();
  steps.save?.();
  steps.onOpen?.();
}

/**
 * The card front must never be blank under a clearing lattice. With the animation library in hand, play the intro;
 * without it (slow network), show the front as it is: .lkp-plain in lokta.css cancels the hidden start states.
 * Returns whether the intro played.
 */
export function showFront<L>(root: { classList: Pick<DOMTokenList, "add"> }, lib: L | null, play: (lib: L) => void): boolean {
  if (lib) play(lib);
  else root.classList.add("lkp-plain", "lkp-settled", "lkp-shine");
  return !!lib;
}

// ---- the centre-out dissolve of the lattice

export type Tile = { i: number; j: number; delay: number };

/** Diamonds across and down the screen: they tile a 3 x 5 grid, 39 in all. */
export const TILE_COLS = 3;
export const TILE_ROWS = 5;

/** Every diamond's half-step position (i across, j down) and its start delay in ms: nearest the centre goes first. */
export function latticeTiles(spread = 650): Tile[] {
  const tiles: Tile[] = [];
  const max = Math.hypot(TILE_COLS, TILE_ROWS);
  for (let j = 0; j <= TILE_ROWS * 2; j++) {
    for (let i = 0; i <= TILE_COLS * 2; i++) {
      if ((i + j) % 2) continue;
      tiles.push({ i, j, delay: Math.round((Math.hypot(i - TILE_COLS, j - TILE_ROWS) / max) * spread) });
    }
  }
  return tiles;
}

// ---- temple bell (module singleton, so the tap handler and the corner button share one element)

let bell: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

export function onBellChange(f: () => void): () => void {
  listeners.add(f);
  return () => void listeners.delete(f);
}
export function bellPlaying(): boolean {
  return !!bell && !bell.paused && !bell.muted;
}
/** Call inside the tap handler, before any await. Does nothing without BELL_SRC. */
export function ringBell(): void {
  if (!BELL_SRC || typeof Audio === "undefined") return;
  if (!bell) {
    bell = new Audio(BELL_SRC);
    bell.volume = 0.7;
    bell.addEventListener("ended", notify);
  }
  bell.muted = false;
  bell.currentTime = 0;
  void bell.play().then(notify, notify);
}
export function toggleBell(): void {
  if (!bell || bell.paused) ringBell();
  else {
    bell.muted = !bell.muted;
    notify();
  }
}
export function pauseBell(): void {
  bell?.pause();
  notify();
}
