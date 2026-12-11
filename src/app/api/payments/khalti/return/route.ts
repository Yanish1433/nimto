// Khalti's return_url. Its query is not trusted: only pidx is read, then looked up.
import { khaltiConfig } from "@/lib/payments/config";
import { settle, unverified } from "@/lib/payments/settle";

export async function GET(request: Request) {
  const host = request.headers.get("host");
  if (!khaltiConfig(host)) return unverified(404);
  const pidx = new URL(request.url).searchParams.get("pidx");
  return pidx && /^[A-Za-z0-9_-]{1,64}$/.test(pidx) ? settle(pidx, host) : unverified(400);
}
