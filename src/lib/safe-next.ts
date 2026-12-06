export const DEFAULT_NEXT = "/dashboard";

const BASE = "http://nimto.invalid";

// `next` comes from a URL anyone can craft, so it is only ever a path on this site.
// Checked twice: on the raw input, and again on the value actually returned, because parsing
// changes the path (dot segments are removed, so "/.//evil.com" parses to "//evil.com").
// Anything that fails goes to the dashboard, including empty or missing.
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return DEFAULT_NEXT;
  // Browsers turn "\" into "/" and drop tabs and newlines, so "/\evil.com" and "/\t/evil.com" become "//evil.com".
  if (/[\\\s\x00-\x1f\x7f]/.test(value)) return DEFAULT_NEXT;
  // No "." or ".." path segments and no encoded dot at all: no real page here needs them.
  const path = value.split(/[?#]/, 1)[0];
  if (/%2e/i.test(value) || path.split("/").some((seg) => seg === "." || seg === "..")) return DEFAULT_NEXT;

  const url = new URL(value, BASE);
  const result = `${url.pathname}${url.search}${url.hash}`;
  // The returned value itself: same origin, one leading slash, no backslash.
  if (url.origin !== BASE || url.pathname.startsWith("//") || result.includes("\\")) return DEFAULT_NEXT;
  return result;
}
