import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache override: Nimto has no ISR yet. Add R2 when it does.
export default defineCloudflareConfig();
