export type HostKind =
  | { kind: "app" }
  | { kind: "wedding"; slug: string }
  | { kind: "invalid" };

export const DEFAULT_ROOT_DOMAIN = "localhost:3000";

const RESERVED = new Set([
  "www",
  "app",
  "api",
  "admin",
  "dashboard",
  "mail",
  "static",
  "assets",
]);

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// "Ram-Sita.Localhost:3000." -> "ram-sita.localhost" (lowercase, no port, no trailing dot)
function hostname(value: string): string {
  return value.trim().toLowerCase().replace(/:\d*$/, "").replace(/\.$/, "");
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 40 && SLUG.test(slug);
}

// The Host header is untrusted input: anything unexpected becomes "invalid".
// Ports are ignored on purpose, so the same code works on any dev or test port.
export function parseHost(host: string, rootDomain: string): HostKind {
  const h = hostname(host);
  const root = hostname(rootDomain);
  if (!h || !root) return { kind: "invalid" };

  if (h === root || h === `www.${root}`) return { kind: "app" };

  const suffix = `.${root}`;
  if (!h.endsWith(suffix)) return { kind: "invalid" };

  const slug = h.slice(0, -suffix.length);
  if (RESERVED.has(slug) || !isValidSlug(slug)) return { kind: "invalid" };
  return { kind: "wedding", slug };
}
