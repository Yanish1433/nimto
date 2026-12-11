// Khalti ePayment, KPG-2 (docs.khalti.com/khalti-epayment, read 2026-12-11). Amounts are paisa.
import type { KhaltiConfig } from "./config";
import { PROVIDER_TIMEOUT_MS, type PaymentRow, type Verdict } from "./types";

async function post(cfg: KhaltiConfig, path: string, body: unknown): Promise<{ ok: boolean; body: Record<string, unknown> }> {
  const res = await fetch(`${cfg.baseUrl}${path}`, {
    method: "POST",
    headers: { Authorization: `Key ${cfg.secretKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    cache: "no-store",
  });
  return { ok: res.ok, body: (await res.json()) as Record<string, unknown> };
}

const isKhaltiPage = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && hostname.endsWith(".khalti.com");
  } catch {
    return false;
  }
};

// Null when Khalti would not start the payment.
export async function initiateKhalti(
  cfg: KhaltiConfig,
  payment: { ref: string; amount: number },
  urls: { return: string; website: string },
): Promise<{ pidx: string; url: string } | null> {
  try {
    const { ok, body } = await post(cfg, "epayment/initiate/", {
      return_url: urls.return,
      website_url: urls.website,
      amount: payment.amount,
      purchase_order_id: payment.ref,
      purchase_order_name: "Nimto Premium",
    });
    const { pidx, payment_url: url } = body;
    if (!ok || typeof pidx !== "string" || typeof url !== "string" || !isKhaltiPage(url)) return null;
    return { pidx, url };
  } catch {
    return null;
  }
}

// The lookup decides; the return URL's own status and amount are never read.
export async function checkKhalti(cfg: KhaltiConfig, payment: PaymentRow): Promise<Verdict> {
  if (!payment.provider_ref) return { state: "failed", raw: null };
  let body: Record<string, unknown>;
  try {
    // Expired and "User canceled" come with HTTP 400 and still carry a status, so the body is read either way.
    ({ body } = await post(cfg, "epayment/lookup/", { pidx: payment.provider_ref }));
  } catch {
    return { state: "pending", raw: null };
  }
  const raw = {
    pidx: body.pidx,
    status: body.status,
    total_amount: body.total_amount,
    transaction_id: body.transaction_id,
    refunded: body.refunded,
  };
  switch (body.status) {
    case "Completed": {
      const matches = body.pidx === payment.provider_ref && body.total_amount === payment.amount && body.refunded !== true;
      return { state: matches ? "paid" : "failed", raw };
    }
    case "User canceled":
      return { state: "cancelled", raw };
    case "Expired":
    case "Canceled":
    case "Failed":
    case "Refunded":
    case "Partially Refunded":
      return { state: "failed", raw };
    default: // Pending, Initiated, or an error body
      return { state: "pending", raw };
  }
}
