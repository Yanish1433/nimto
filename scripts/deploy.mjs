// Builds and deploys the Worker with the production hosts set in the child env.
// The hosts live here, in one place, so no .env file can change what gets inlined into the bundle
// (NEXT_PUBLIC_ values are fixed at build time, and variables already in the environment win over .env files).
// Usage: npm run deploy   (needs `npx wrangler login` first, and the two Supabase values below in the environment)
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deployProblems } from "./deploy-guard.mjs";

// The Supabase URL and publishable key are public by design (RLS guards the data), but they come from the
// environment (passed to the build by ...process.env below) so this file names no project.
// The guard also refuses a secret key in any .env* file: the OpenNext build compiles those into the Worker.
const root = fileURLToPath(new URL("..", import.meta.url));
const envFiles = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.startsWith(".env"))
  .map((entry) => ({ name: entry.name, text: readFileSync(join(root, entry.name), "utf8") }));
const problems = deployProblems({ envFiles, env: process.env });
if (problems.length) {
  for (const problem of problems) console.error(problem);
  console.error("Deploy stopped before building.");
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
