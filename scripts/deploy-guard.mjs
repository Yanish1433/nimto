// Checks run before `npm run deploy` builds anything. Pure: the caller reads the files and the environment.
//
// Why .env* files matter: the OpenNext Cloudflare build copies every value from the project's .env* files
// into .open-next/cloudflare/next-env.mjs, which the Worker loads. A secret key in .env.local would ship
// inside the deployed Worker.

// Payment secrets (see docs/payments.md). eSewa's published sandbox key is public, so it alone may sit in a file.
const PAYMENT_SECRETS = ["PAYMENT_CONFIRM_SECRET", "KHALTI_SECRET_KEY", "ESEWA_SECRET_KEY"];
const ESEWA_TEST_SECRET_KEY = "8gBm/:&EnhH.1/q";

// KEY=value, optionally "export KEY=value". Comments and blank lines don't match.
const ASSIGNMENT = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_.]*)\s*=\s*(.*)$/;

// envFiles: [{ name, text }] for each .env* file in the project root. env: the process environment.
// Returns a list of problems; empty means the deploy may go ahead. Messages never repeat a key's value.
export function deployProblems({ envFiles, env }) {
  const problems = [];

  for (const { name, text } of envFiles) {
    for (const line of text.split(/\r?\n/)) {
      const match = ASSIGNMENT.exec(line);
      if (!match) continue;
      const [, key, rawValue] = match;
      const value = rawValue.trim().replace(/^["'`]/, "");
      if (key === "SUPABASE_SECRET_KEY" || value.startsWith("sb_secret_")) {
        problems.push(
          `${name} sets ${key} to a Supabase secret key, and the build would compile it into the Worker. ` +
            `Move it to a Wrangler secret (npx wrangler secret put ${key}) or out of the .env* files before deploying.`,
        );
      }
      const set = value.replace(/["'`]?\s*(#.*)?$/, "");
      if (PAYMENT_SECRETS.includes(key) && set && !(key === "ESEWA_SECRET_KEY" && set === ESEWA_TEST_SECRET_KEY)) {
        problems.push(
          `${name} sets ${key}, a payment secret, and the build would compile it into the Worker. ` +
            `Move it to a Wrangler secret (npx wrangler secret put ${key}) or out of the .env* files before deploying.`,
        );
      }
    }
  }

  for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]) {
    if (!env[key]) problems.push(`Set ${key} in the environment before deploying (Supabase > Project Settings > API).`);
  }
  const publishable = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (publishable && !publishable.startsWith("sb_publishable_")) {
    problems.push(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be the publishable key (sb_publishable_...). " +
        "It is inlined into the public bundle, so a secret or legacy service_role key must never go there.",
    );
  }

  return problems;
}
