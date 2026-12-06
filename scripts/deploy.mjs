// Builds and deploys the Worker with the production hosts set in the child env.
// The hosts live here, in one place, so no .env file can change what gets inlined into the bundle
// (NEXT_PUBLIC_ values are fixed at build time, and variables already in the environment win over .env files).
// Usage: npm run deploy   (needs `npx wrangler login` first)
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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
