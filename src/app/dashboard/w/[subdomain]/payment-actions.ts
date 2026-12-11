"use server";

// Starting a payment. Server Actions are POSTs and public endpoints: each asks Supabase Auth for the user, and
// start_payment() (0014_payments.sql) checks that user owns the wedding and sets the amount itself.
import { confirmSecret, esewaConfig, khaltiConfig } from "../../../../lib/payments/config";
import { esewaForm } from "../../../../lib/payments/esewa";
import { initiateKhalti } from "../../../../lib/payments/khalti";
import type { Provider } from "../../../../lib/payments/types";
import { appUrl } from "../../../../lib/site";
import { supabaseEnv } from "../../../../lib/supabase/env";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

type Failed = { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (error: string): Failed => ({ ok: false, error });
const UNAVAILABLE = "That payment method isn't available right now.";
const NOT_STARTED = "Couldn't start the payment. Nothing was charged; try again.";

async function start(weddingId: unknown, provider: Provider) {
  if (typeof weddingId !== "string" || !UUID.test(weddingId)) return fail("Reload the page and try again.");
  const signedOut = fail("You've been signed out. Sign in again, then try once more.");
  if (!supabaseEnv()) return signedOut;
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return signedOut;
  const { data, error } = await supabase.rpc("start_payment", { p_wedding: weddingId, p_provider: provider });
  if (error) {
    if (error.code === "42501") return fail("Only the wedding's owner can pay for it.");
    if (error.code === "P0001") return fail("This wedding is already unlocked. Reload the page.");
    console.error("[payments] start failed", { code: error.code, message: error.message });
    return fail(NOT_STARTED);
  }
  return { ok: true as const, supabase, payment: data as { ref: string; amount: number } };
}

export async function startEsewaPayment(weddingId: string): Promise<Failed | { ok: true; url: string; fields: Record<string, string> }> {
  const cfg = esewaConfig();
  if (!cfg || !confirmSecret()) return fail(UNAVAILABLE);
  const started = await start(weddingId, "esewa");
  if (!started.ok) return started;
  const form = await esewaForm(cfg, started.payment, {
    success: `${appUrl()}/api/payments/esewa/success`,
    failure: `${appUrl()}/api/payments/check/${started.payment.ref}`,
  });
  return { ok: true, ...form };
}

export async function startKhaltiPayment(weddingId: string): Promise<Failed | { ok: true; url: string }> {
  const cfg = khaltiConfig();
  const secret = confirmSecret();
  if (!cfg || !secret) return fail(UNAVAILABLE);
  const started = await start(weddingId, "khalti");
  if (!started.ok) return started;
  const khalti = await initiateKhalti(cfg, started.payment, {
    return: `${appUrl()}/api/payments/khalti/return`,
    website: appUrl(),
  });
  if (!khalti) return fail(NOT_STARTED);
  // Without the pidx on the row the return could not be matched, so don't send anyone to pay.
  const { error } = await started.supabase.rpc("set_payment_provider_ref", {
    p_ref: started.payment.ref,
    p_provider_ref: khalti.pidx,
    p_secret: secret,
  });
  if (error) {
    console.error("[payments] could not store pidx", { code: error.code, message: error.message });
    return fail(NOT_STARTED);
  }
  return { ok: true, url: khalti.url };
}
