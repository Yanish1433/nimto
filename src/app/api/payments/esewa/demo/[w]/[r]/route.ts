// The way back from the eSewa demo (docs/payments.md). It writes nothing, asks nobody and reads nothing from the
// request but these two path segments: eSewa's "?data=" is ignored. Anyone can open it, so all it does is redirect
// to our own address. The editor behind it checks who is signed in.
//
// Keep it that way: no Supabase, no settle(), no payment settings.
import { isValidSlug } from "../../../../../../../lib/host";
import { appUrl } from "../../../../../../../lib/site";

const RESULTS: Record<string, string> = { done: "demo", cancelled: "demo-cancelled" };

export async function GET(_request: Request, { params }: { params: Promise<{ w: string; r: string }> }) {
  const { w, r } = await params;
  const path = isValidSlug(w) && Object.hasOwn(RESULTS, r) ? `/dashboard/w/${encodeURIComponent(w)}?payment=${RESULTS[r]}#premium` : "/dashboard";
  return new Response(null, { status: 303, headers: { Location: `${appUrl()}${path}`, "Cache-Control": "no-store" } });
}
