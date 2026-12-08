// The brand fonts (Eczar 600, Anek Devanagari 400/600) are self-hosted: the @font-face rules and the classes
// that bind --font-eczar and --font-anek are in src/app/globals.css. Wedding pages never use them.

/** Sign-in and the dashboard: both scripts load at once, since people type Nepali there. */
export const brandFontClasses = "nm-brand font-body";
