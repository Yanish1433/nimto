// eSewa's failure_url (a path, because eSewa appends its own query) and the editor's "Check again".
// Safe to open any number of times: it only records what the provider says.
import { settle, unverified } from "@/lib/payments/settle";

const REF = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return REF.test(ref) ? settle(ref) : unverified(404);
}
