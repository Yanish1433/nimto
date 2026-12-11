"use server";

// Starting a payment. Server Actions are POSTs and public endpoints: each asks Supabase Auth for the user, and
// start_payment() (0014_payments.sql) checks that user owns the wedding and sets the amount itself.
// The demo (startEsewaDemo) writes nothing: it only sends a member to eSewa's test page and back.
import { headers } from "next/headers";
import { isValidSlug } from "../../../../lib/host";
import { confirmSecret, esewaConfig, esewaDemoConfig, khaltiConfig, paymentOptions } from "../../../../lib/payments/config";
import { esewaForm } from "../../../../lib/payments/esewa";
import { initiateKhalti } from "../../../../lib/payments/khalti";
import { PRICE_PAISA } from "../../../../lib/payments/price";
import type { Provider } from "../../../../lib/payments/types";
import { appUrl } from "../../../../lib/site";
import { supabaseEnv } from "../../../../lib/supabase/env";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

// checkRef: this wedding already has a payment open, and this is its reference.
type Failed = { ok: false; error: string; checkRef?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (error: string): Failed => ({ ok: false, error });
const UNAVAILABLE = "That payment method isn't available right now.";
const NOT_STARTED = "Couldn't start the payment. Nothing was charged; try again.";

const requestHost = async () => (await headers()).get("host");

// The wedding id is a real one's shape and someone is signed in.
async function signedIn(weddingId: unknown) {
  if (typeof weddingId !== "string" || !UUID.test(weddingId)) return fail("Reload the page and try again.");
  const signedOut = fail("You've been signed out. Sign in again, then try once more.");
  if (!supabaseEnv()) return signedOut;
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return signedOut;
  return { ok: true as const, supabase, weddingId };
}

async function start(id: unknown, provider: Provider, live: boolean) {
  const session = await signedIn(id);
  if (!session.ok) return session;
  const { supabase, weddingId } = session;
  const { data, error } = await supabase.rpc("start_payment", { p_wedding: weddingId, p_provider: provider, p_live: live });
  if (error) {
    if (error.code === "42501") return fail("Only the wedding's owner can pay for it.");
    if (error.code === "P0001") return fail("This wedding is already unlocked. Reload the page.");
    if (error.code === "NMT10") return fail("Too many payment tries for this wedding today. Try again tomorrow.");
    console.error("[payments] start failed", { code: error.code, message: error.message });
    return fail(NOT_STARTED);
  }
  const started = data as { ref: string; amount: number; in_progress?: boolean };
  if (started.in_progress) return { ...fail("A payment is in progress —"), checkRef: started.ref };
  return { ok: true as const, supabase, payment: started };
}

export async function startEsewaPayment(weddingId: string): Promise<Failed | { ok: true; url: string; fields: Record<string, string> }> {
  const cfg = esewaConfig(await requestHost());
  if (!cfg || !confirmSecret()) return fail(UNAVAILABLE);
  const started = await start(weddingId, "esewa", !cfg.test);
  if (!started.ok) return started;
  const form = await esewaForm(cfg, started.payment, {
    success: `${appUrl()}/api/payments/esewa/success`,
    failure: `${appUrl()}/api/payments/check/${started.payment.ref}`,
  });
  return { ok: true, ...form };
}

export async function startEsewaDemo(id: string): Promise<Failed | { ok: true; url: string; fields: Record<string, string> }> {
  if (!paymentOptions(await requestHost()).demo) return fail(UNAVAILABLE);
  const session = await signedIn(id);
  if (!session.ok) return session;
  const { supabase, weddingId } = session;
  const notYours = fail("This isn't in your wedding any more. Reload the page.");
  // A published wedding's row is readable by everyone, so ask the member function itself.
  const { data: member } = await supabase.rpc("is_wedding_member", { wid: weddingId });
  if (member !== true) return notYours;
  const { data: wedding } = await supabase.from("weddings").select("subdomain").eq("id", weddingId).maybeSingle();
  const subdomain: unknown = wedding?.subdomain;
  if (typeof subdomain !== "string" || !isValidSlug(subdomain)) return notYours;
  // Path segments, not a query: eSewa appends its own "?data=" to success_url.
  const back = `${appUrl()}/api/payments/esewa/demo/${subdomain}`;
  const form = await esewaForm(
    esewaDemoConfig(),
    { ref: `demo-${crypto.randomUUID()}`, amount: PRICE_PAISA },
    { success: `${back}/done`, failure: `${back}/cancelled` },
  );
  return { ok: true, ...form };
}

export async function startKhaltiPayment(weddingId: string): Promise<Failed | { ok: true; url: string }> {
  const cfg = khaltiConfig(await requestHost());
  const secret = confirmSecret();
  if (!cfg || !secret) return fail(UNAVAILABLE);
  const started = await start(weddingId, "khalti", !cfg.test);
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
