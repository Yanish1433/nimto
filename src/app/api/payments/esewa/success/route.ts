// eSewa's success_url: ?data= is base64 JSON signed with our eSewa key.
import { esewaConfig } from "@/lib/payments/config";
import { readEsewaResponse } from "@/lib/payments/esewa";
import { settle, unverified } from "@/lib/payments/settle";

export async function GET(request: Request) {
  const host = request.headers.get("host");
  const cfg = esewaConfig(host);
  if (!cfg) return unverified(404);
  const data = new URL(request.url).searchParams.get("data");
  const ref = data ? await readEsewaResponse(data, cfg) : null;
  return ref ? settle(ref, host) : unverified(400);
}
