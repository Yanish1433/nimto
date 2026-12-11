// eSewa's failure_url (a path, because eSewa appends its own query) and the editor's "Check again".
// Safe to open any number of times: it only records what the provider says.
import { settle, unverified } from "../../../../../lib/payments/settle";

const REF = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  // Both answers carry Cache-Control: no-store.
  return REF.test(ref) ? settle(ref, request.headers.get("host")) : unverified(404);
}
