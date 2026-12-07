// Starts the built app with `next start` and checks the subdomain routing.
// Usage: PORT=4310 node scripts/boot-check.mjs   (run `npm run build` first)
// The build must use a localhost root domain (the default, or NEXT_PUBLIC_ROOT_DOMAIN=localhost:3000):
// the root domain is fixed at build time, and the checks below rely on it.
import { spawn } from "node:child_process";
import http from "node:http";
import net from "node:net";
import { fileURLToPath } from "node:url";

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Set PORT to a free port, e.g. PORT=4310");
  process.exit(1);
}

const rootEnv = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
if (rootEnv && rootEnv.split(":")[0].toLowerCase() !== "localhost") {
  console.error(`NEXT_PUBLIC_ROOT_DOMAIN is "${rootEnv}". Build and check with a localhost root domain.`);
  process.exit(1);
}

// The Host header is set by hand, so we use http.request (fetch forbids it).
function get(host, path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path, headers: { host }, timeout: 5000 },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => resolve({ status: res.statusCode, body, headers: res.headers }));
      },
    );
    req.on("timeout", () => req.destroy(new Error("request timed out")));
    req.on("error", reject);
    req.end();
  });
}

// Location may be relative or absolute, encoded or not: compare the decoded path and query.
function samePath(location, expected) {
  if (!location) return false;
  const u = new URL(location, "http://x");
  return decodeURIComponent(u.pathname + u.search) === expected;
}

// A relative Location, or an absolute one on the host we asked: never another site.
function staysOnSite(location, host) {
  if (!location) return false;
  const u = new URL(location, `http://${host}`);
  return u.host === host && !u.pathname.startsWith("//");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitUntilUp(server) {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error(`next start exited with code ${server.exitCode}`);
    try {
      await get(`localhost:${port}`, "/");
      return;
    } catch {
      await sleep(500);
    }
  }
  throw new Error("server did not answer within 30 seconds");
}

const checks = [
  { name: "root host serves Nimto", host: `localhost:${port}`, path: "/", status: 200, texts: ["Nimto", "तपाईंको निम्तो"] },
  { name: "subdomain serves the wedding", host: `ram-sita.localhost:${port}`, path: "/", status: 200, texts: [">Mehendi</h3>", "Dress code", "RSVP opens soon", "sd-card"], absent: ["db-window"] },
  { name: "premium wedding renders the Dabu template", host: `sujan-anjali.localhost:${port}`, path: "/", status: 200, texts: [">Swayambar</h3>", "db-window", "RSVP opens soon"], absent: ["sd-card"] },
  { name: "unknown wedding slug is 404", host: `nobody-here.localhost:${port}`, path: "/", status: 404 },
  { name: "reserved subdomain is 404", host: `admin.localhost:${port}`, path: "/", status: 404 },
  { name: "two-level subdomain is 404", host: `a.ram-sita.localhost:${port}`, path: "/", status: 404 },
  { name: "/w/... is blocked on the root host", host: `localhost:${port}`, path: "/w/ram-sita", status: 404 },
  { name: "wedding pages set no cookies", host: `ram-sita.localhost:${port}`, path: "/", status: 200, noCookies: true },
  // Sign-in (N6). No Supabase env here, so nobody can be signed in.
  { name: "/login serves the email form", host: `localhost:${port}`, path: "/login", status: 200, texts: ['type="email"', 'name="email"', "Send me a sign-in link"] },
  { name: "/dashboard signed out redirects to /login", host: `localhost:${port}`, path: "/dashboard", status: 307, location: "/login?next=/dashboard" },
  { name: "a bad sign-in link goes back to /login", host: `localhost:${port}`, path: "/auth/confirm?token_hash=x&type=email&next=//evil.com", status: 307, location: "/login?error=link" },
  { name: "a dot-segment next never leaves the site", host: `localhost:${port}`, path: "/auth/confirm?next=/.//evil.com&code=x", status: 307, location: "/login?error=link", sameOrigin: true },
  { name: "/login is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/login", status: 404 },
  { name: "/dashboard is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/dashboard", status: 404 },
  { name: "/auth/confirm is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/auth/confirm", status: 404 },
  // The couple's editor (N7).
  { name: "/dashboard/w/x signed out redirects to /login", host: `localhost:${port}`, path: "/dashboard/w/x", status: 307, location: "/login?next=/dashboard/w/x", sameOrigin: true },
  { name: "/dashboard/w/ram-sita signed out redirects to /login", host: `localhost:${port}`, path: "/dashboard/w/ram-sita", status: 307, location: "/login?next=/dashboard/w/ram-sita", sameOrigin: true },
  { name: "/dashboard/w/x is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/dashboard/w/x", status: 404 },
  // Preview (N8).
  { name: "/dashboard/w/x/preview signed out redirects to /login", host: `localhost:${port}`, path: "/dashboard/w/x/preview", status: 307, location: "/login?next=/dashboard/w/x/preview", sameOrigin: true },
  { name: "/dashboard/w/ram-sita/preview signed out redirects to /login", host: `localhost:${port}`, path: "/dashboard/w/ram-sita/preview", status: 307, location: "/login?next=/dashboard/w/ram-sita/preview", sameOrigin: true },
  { name: "/dashboard/w/x/preview is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/dashboard/w/x/preview", status: 404 },
  // Marketing pages (D1): served on the app host only.
  { name: "/templates lists the designs", host: `localhost:${port}`, path: "/templates", status: 200, texts: ["Wedding website designs", "Sindoor", "Dabu", "More designs coming"] },
  { name: "/about serves the about page", host: `localhost:${port}`, path: "/about", status: 200, texts: ["Nimto puts a Nepali wedding on one link"] },
  { name: "/contact serves the contact page", host: `localhost:${port}`, path: "/contact", status: 200, texts: ["Contact Nimto", "Ways to reach us"] },
  { name: "/templates is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/templates", status: 404 },
  { name: "/about is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/about", status: 404 },
  { name: "/contact is 404 on a wedding subdomain", host: `ram-sita.localhost:${port}`, path: "/contact", status: 404 },
];

const inUse = await new Promise((resolve) => {
  const socket = net.connect(port, "127.0.0.1");
  socket.once("connect", () => (socket.destroy(), resolve(true)));
  socket.once("error", () => resolve(false));
});
if (inUse) {
  console.error(`Something already answers on port ${port}. Pick a free port.`);
  process.exit(1);
}

// Run Next's own entry file with the current node: no shell, so server.pid is the server itself.
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const server = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
  stdio: ["ignore", "inherit", "inherit"],
});

function killServer() {
  if (server.exitCode === null) server.kill();
}

let failed = false;
try {
  await waitUntilUp(server);
  for (const c of checks) {
    if (server.exitCode !== null) throw new Error("the server exited during the checks");
    const res = await get(c.host, c.path);
    const ok = res.status === c.status && (c.texts ?? []).every((t) => res.body.includes(t)) &&
      (c.absent ?? []).every((t) => !res.body.includes(t)) &&
      (!c.location || samePath(res.headers.location, c.location)) &&
      (!c.noCookies || !res.headers["set-cookie"]) &&
      (!c.sameOrigin || staysOnSite(res.headers.location, c.host));
    console.log(`${ok ? "PASS" : "FAIL"}  ${c.name} (HTTP ${res.status})`);
    if (!ok) failed = true;
  }
  if (server.exitCode !== null) throw new Error("the server exited during the checks");
} catch (err) {
  console.error(`FAIL  ${err.message}`);
  failed = true;
} finally {
  killServer();
}
process.exit(failed ? 1 : 0);
