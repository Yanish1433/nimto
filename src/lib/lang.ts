export const LANGS = ["en", "ne"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_COOKIE = "nimto-lang";

/** Anything but a known code is English. */
export function parseLang(value: string | undefined | null): Lang {
  return value === "ne" ? "ne" : "en";
}
