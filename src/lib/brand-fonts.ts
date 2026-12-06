import { preload } from "react-dom";

// The brand fonts (Eczar 600, Anek Devanagari 400/600) are self-hosted: the @font-face rules and the classes
// that bind --font-eczar and --font-anek are in src/app/globals.css. Wedding pages never use them.

/** Sign-in and the dashboard: both scripts load at once, since people type Nepali there. */
export const brandFontClasses = "nm-brand font-body";

/** Marketing pages: Latin at once, Devanagari after the page loads (see DevanagariFonts). */
export const marketingFontClasses = "nm-brand-deferred font-body";

/**
 * The files the first screen's headline and lead draw with: Latin only. Anek 600 (buttons, labels) is left to
 * load when the page is laid out: it is not part of the largest paint, and preloading it delayed that paint.
 */
export const FIRST_SCREEN_FONTS = ["/fonts/eczar-600-latin.woff2", "/fonts/anek-devanagari-400-latin.woff2"] as const;

/** Preload the first screen's font files. Call it while rendering a marketing page. */
export function preloadFirstScreenFonts() {
  for (const href of FIRST_SCREEN_FONTS) preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
