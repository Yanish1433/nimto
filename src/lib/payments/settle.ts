// Every way back from eSewa or Khalti ends here: look the payment up, ask the provider, record it, and send
// the couple to their editor. Works without a session (the payment's reference and the server's secret are
// enough), and takes nothing but that reference from the request.
import "server-only";
import { supabaseEnv } from "../supabase/env";
import { createSupabasePublicClient } from "../supabase/server";
import { appUrl } from "../site";
import { confirmSecret, esewaConfig, khaltiConfig } from "./config";
import { checkEsewa } from "./esewa";
import { checkKhalti } from "./khalti";
import type { PaymentRow, Verdict } from "./types";

export type Result = "ok" | "pending" | "cancelled" | "failed";

// For when there is no wedding to go back to: the payment is unknown, unreadable or unverifiable.
export function unverified(status: number): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Payment not confirmed</title><body style="font:17px/1.6 system-ui;max-width:32rem;margin:15vh auto;padding:0 1.25rem">
<h1 style="font-size:1.5rem">We couldn't confirm that payment</h1>
<p>Nothing was unlocked. If money left your account, keep the transaction code and contact us; do not pay again.</p>
<p><a href="/dashboard">Back to your weddings</a></p>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function settle(key: string): Promise<Response> {
  const secret = confirmSecret();
  if (!secret || !supabaseEnv()) return unverified(503);
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase.rpc("get_payment", { p_key: key, p_secret: secret });
  if (error) {
    console.error("[payments] lookup failed", { code: error.code, message: error.message });
    return unverified(503);
  }
  const payment = data as PaymentRow | null;
  if (!payment) return unverified(404);

  let result: Result = "ok";
  if (payment.status !== "paid") {
    const verdict = await ask(payment);
    if (verdict.state === "paid") {
      const { error: confirmError } = await supabase.rpc("confirm_payment", {
        p_ref: payment.ref,
        p_provider: payment.provider,
        p_amount: payment.amount,
        p_secret: secret,
        p_raw: verdict.raw,
      });
      if (confirmError) {
        // The money arrived but is not recorded: "pending" lets the couple check again, which retries this.
        console.error("[payments] confirm failed", { ref: payment.ref, code: confirmError.code, message: confirmError.message });
        result = "pending";
      }
    } else {
      result = verdict.state;
    }
  }

  if (!payment.subdomain) return unverified(404);
  // Only our own address, and only the wedding stored on the payment.
  const url = new URL(`/dashboard/w/${encodeURIComponent(payment.subdomain)}`, appUrl());
  url.searchParams.set("payment", result);
  if (result === "pending") url.searchParams.set("ref", payment.ref);
  url.hash = "premium";
  return new Response(null, { status: 303, headers: { Location: url.toString(), "Cache-Control": "no-store" } });
}

async function ask(payment: PaymentRow): Promise<Verdict> {
  if (payment.provider === "esewa") {
    const cfg = esewaConfig();
    return cfg ? checkEsewa(cfg, payment) : { state: "pending", raw: null };
  }
  const cfg = khaltiConfig();
  return cfg ? checkKhalti(cfg, payment) : { state: "pending", raw: null };
}
