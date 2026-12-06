// Builds and deploys the Worker with the production hosts set in the child env.
// The hosts live here, in one place, so no .env file can change what gets inlined into the bundle
// (NEXT_PUBLIC_ values are fixed at build time, and variables already in the environment win over .env files).
// Usage: npm run deploy   (needs `npx wrangler login` first, and the two Supabase values below in the environment)
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// The Supabase URL and publishable key are public by design (RLS guards the data), but they come from the
// environment (passed to the build by ...process.env below) so this file names no project.
// Never put the secret key here or in any NEXT_PUBLIC_ value.
const supabase = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"];
const missing = supabase.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Set ${missing.join(" and ")} in the environment before deploying (Supabase > Project Settings > API).`);
  process.exit(1);
}
if (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_")) {
  console.error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key (sb_publishable_...).");
  process.exit(1);
}

const env = {
  ...process.env,
  NEXT_PUBLIC_ROOT_DOMAIN: "yanish.com.np",
  NEXT_PUBLIC_APP_HOST: "nimto.yanish.com.np",
};

const cli = fileURLToPath(new URL("../node_modules/@opennextjs/cloudflare/dist/cli/index.js", import.meta.url));

for (const step of ["build", "deploy"]) {
  const result = spawnSync(process.execPath, [cli, step], { env, stdio: "inherit" });
  if (result.status !== 0) {
    console.error(`opennextjs-cloudflare ${step} failed`);
    process.exit(result.status ?? 1);
  }
}
