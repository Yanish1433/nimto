// Checks run before `npm run deploy` builds anything. Pure: the caller reads the files and the environment.
//
// Why .env* files matter: the OpenNext Cloudflare build copies every value from the project's .env* files
// into .open-next/cloudflare/next-env.mjs, which the Worker loads. A secret key in .env.local would ship
// inside the deployed Worker.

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
