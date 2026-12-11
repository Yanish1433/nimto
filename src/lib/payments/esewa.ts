// eSewa ePay v2 (developer.esewa.com.np/pages/Epay, read 2026-12-11). Web Crypto only, so it runs in the Worker.
import type { EsewaConfig } from "./config";
import { PROVIDER_TIMEOUT_MS, type PaymentRow, type Verdict } from "./types";

const SIGNED_REQUEST_FIELDS = "total_amount,transaction_uuid,product_code";

const hmacKey = (secret: string, usage: "sign" | "verify") =>
  crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);

// HMAC-SHA256, base64.
export async function sign(message: string, secret: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), new TextEncoder().encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(mac)));
}

const message = (names: string[], values: Record<string, unknown>) => names.map((n) => `${n}=${String(values[n])}`).join(",");

// Rupees, as eSewa takes them: 149900 paisa -> "1499".
export const rupees = (paisa: number) => String(paisa / 100);

// eSewa writes amounts back as "1,499.0", 1499 or 1499.0. NaN for anything else.
export function toPaisa(amount: unknown): number {
  const text = typeof amount === "number" ? String(amount) : typeof amount === "string" ? amount.replaceAll(",", "").trim() : "";
  return text ? Math.round(Number(text) * 100) : Number.NaN;
}

export async function esewaForm(
  cfg: EsewaConfig,
  payment: { ref: string; amount: number },
  urls: { success: string; failure: string },
): Promise<{ url: string; fields: Record<string, string> }> {
  const total = rupees(payment.amount);
  const fields: Record<string, string> = {
    amount: total,
    tax_amount: "0",
    product_service_charge: "0",
    product_delivery_charge: "0",
    total_amount: total,
    transaction_uuid: payment.ref,
    product_code: cfg.productCode,
    success_url: urls.success,
    failure_url: urls.failure,
    signed_field_names: SIGNED_REQUEST_FIELDS,
  };
  fields.signature = await sign(message(SIGNED_REQUEST_FIELDS.split(","), fields), cfg.secretKey);
  return { url: cfg.formUrl, fields };
}

// The success redirect's ?data= is base64 JSON signed over its own signed_field_names, in that order.
// Returns the payment's reference, or null for anything that does not carry a good signature.
export async function readEsewaResponse(data: string, cfg: EsewaConfig): Promise<string | null> {
  try {
    // A "+" in an unencoded query string arrives as a space.
    const json = atob(data.replaceAll(" ", "+"));
    const body = JSON.parse(new TextDecoder().decode(Uint8Array.from(json, (c) => c.charCodeAt(0)))) as Record<string, unknown>;
    const names = String(body.signed_field_names).split(",");
    if (!["transaction_uuid", "total_amount", "status", "product_code"].every((n) => names.includes(n))) return null;
    const mac = Uint8Array.from(atob(String(body.signature)), (c) => c.charCodeAt(0));
    // subtle.verify compares in constant time.
    const good = await crypto.subtle.verify("HMAC", await hmacKey(cfg.secretKey, "verify"), mac, new TextEncoder().encode(message(names, body)));
    if (!good || body.product_code !== cfg.productCode || typeof body.transaction_uuid !== "string") return null;
    return body.transaction_uuid;
  } catch {
    return null;
  }
}

// The status API is what decides: nothing is paid on the redirect's word alone.
export async function checkEsewa(cfg: EsewaConfig, payment: PaymentRow): Promise<Verdict> {
  const query = new URLSearchParams({
    product_code: cfg.productCode,
    total_amount: rupees(payment.amount),
    transaction_uuid: payment.ref,
  });
  let body: Record<string, unknown>;
  try {
    const res = await fetch(`${cfg.statusUrl}?${query}`, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS), cache: "no-store" });
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    return { state: "pending", raw: null }; // no answer is not a "no"
  }
  const raw = {
    status: body.status,
    ref_id: body.ref_id,
    total_amount: body.total_amount,
    transaction_uuid: body.transaction_uuid,
    product_code: body.product_code,
  };
  switch (body.status) {
    case "COMPLETE": {
      const matches =
        body.product_code === cfg.productCode && body.transaction_uuid === payment.ref && toPaisa(body.total_amount) === payment.amount;
      return { state: matches ? "paid" : "failed", raw };
    }
    case "NOT_FOUND":
    case "CANCELED":
      return { state: "cancelled", raw };
    case "FULL_REFUND":
    case "PARTIAL_REFUND":
      return { state: "failed", raw };
    default: // PENDING, AMBIGUOUS, "service unavailable"
      return { state: "pending", raw };
  }
}
