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
  "nimto",
]);

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// "Ram-Sita.Localhost:3000." -> "ram-sita.localhost" (lowercase, no port, no trailing dot)
function hostname(value: string): string {
  return value.trim().toLowerCase().replace(/:\d*$/, "").replace(/\.$/, "");
}

// Words the app keeps for itself; the database refuses them too (0001_weddings.sql).
export function isReservedSlug(slug: string): boolean {
  return RESERVED.has(slug);
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 40 && SLUG.test(slug);
}

// The Host header is untrusted input: anything unexpected becomes "invalid".
// Ports are ignored on purpose, so the same code works on any dev or test port.
// rootDomain is what weddings hang off (<slug>.<root>). appHost is the host that serves the app;
// it defaults to the root domain. When it differs, the bare root domain belongs to someone else
// (the portfolio) and is never ours.
// allowIp (development only) treats an IPv4 address as the app, for phone testing over Wi-Fi.
export function parseHost(
  host: string,
  rootDomain: string,
  allowIp = false,
  appHost: string = rootDomain,
): HostKind {
  const h = hostname(host);
  const root = hostname(rootDomain);
  const app = hostname(appHost);
  if (!h || !root || !app) return { kind: "invalid" };

  if (allowIp && IPV4.test(h)) return { kind: "app" };

  if (h === app) return { kind: "app" };
  if (app === root && h === `www.${root}`) return { kind: "app" };
  // Documentation: the check below would also reject it. The bare root is the portfolio when the app host differs.
  if (h === root) return { kind: "invalid" };

  const suffix = `.${root}`;
  if (!h.endsWith(suffix)) return { kind: "invalid" };

  const slug = h.slice(0, -suffix.length);
  if (RESERVED.has(slug) || !isValidSlug(slug)) return { kind: "invalid" };
  return { kind: "wedding", slug };
}
