export const DEFAULT_NEXT = "/dashboard";

const BASE = "http://nimto.invalid";

// `next` comes from a URL anyone can craft, so it is only ever a path on this site.
// It must start with a single "/", with no backslash, whitespace or control characters
// (browsers turn "\" into "/" and drop tabs, so "/\evil.com" and "/\t/evil.com" become "//evil.com").
// Anything else, including empty or missing, goes to the dashboard.
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return DEFAULT_NEXT;
  if (/[\\\s\x00-\x1f\x7f]/.test(value)) return DEFAULT_NEXT;
  // Second guard: resolved against a dummy origin it must stay on that origin.
  const url = new URL(value, BASE);
  if (url.origin !== BASE) return DEFAULT_NEXT;
  return `${url.pathname}${url.search}${url.hash}`;
}
