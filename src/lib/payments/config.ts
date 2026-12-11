// Payment settings, from server-only variables (never NEXT_PUBLIC_). Secrets come from Worker secrets or
// .dev.vars; scripts/deploy-guard.mjs refuses them in .env* files, which the build would compile in.
//
// Test mode is allowed only on a developer's own machine, or where PAYMENT_ALLOW_TEST=1 says so (staging):
// eSewa's test account is public, so test mode on the live site would unlock premium for free. There eSewa runs
// as a demo instead: the same test page, but no payment row and no way to unlock anything.
import "server-only";
import { appUrl } from "../site";

export type EsewaConfig = { test: boolean; productCode: string; secretKey: string; formUrl: string; statusUrl: string };
export type KhaltiConfig = { test: boolean; secretKey: string; baseUrl: string };

// eSewa's own published sandbox values (developer.esewa.com.np/pages/Epay): public, safe to commit.
export const ESEWA_TEST_PRODUCT_CODE = "EPAYTEST";
export const ESEWA_TEST_SECRET_KEY = "8gBm/:&EnhH.1/q";
const ESEWA_TEST_FORM_URL = "https://rc-epay.esewa.com.np/api/epay/main/v2/form";
const ESEWA_TEST_STATUS_URL = "https://rc.esewa.com.np/api/epay/transaction/status/";

export function isLocalHost(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

// requestHost is the request's Host header (request.url would not do: `next start` builds it from its own bind
// address). Both it and the built-in app address must be local, so a build made with a localhost value and then
// deployed still refuses test mode.
function testAllowed(requestHost: string | null): boolean {
  if (process.env.PAYMENT_ALLOW_TEST === "1") return true;
  if (!requestHost || /[@/\\?#]/.test(requestHost)) return false;
  return isLocalHost(appUrl()) && isLocalHost(`http://${requestHost}`);
}

// Unset means test. Anything but "test" or "live" ("off", or a mistake) turns that provider off.
function mode(value: string | undefined): "test" | "live" | null {
  const m = value?.trim() || "test";
  return m === "test" || m === "live" ? m : null;
}

export function esewaConfig(requestHost: string | null): EsewaConfig | null {
  const m = mode(process.env.ESEWA_MODE);
  if (!m) return null;
  const test = m === "test";
  if (test && !testAllowed(requestHost)) return null;
  // Live has no fallback: without its own code and key it is off, never signed with the public test key.
  const productCode = process.env.ESEWA_PRODUCT_CODE || (test ? ESEWA_TEST_PRODUCT_CODE : "");
  const secretKey = process.env.ESEWA_SECRET_KEY || (test ? ESEWA_TEST_SECRET_KEY : "");
  if (!productCode || !secretKey) return null;
  return {
    test,
    productCode,
    secretKey,
    formUrl: test ? ESEWA_TEST_FORM_URL : "https://epay.esewa.com.np/api/epay/main/v2/form",
    statusUrl: test ? ESEWA_TEST_STATUS_URL : "https://esewa.com.np/api/epay/transaction/status/",
  };
}

// For the demo only: always the public sandbox values, whatever ESEWA_SECRET_KEY or ESEWA_PRODUCT_CODE hold.
export function esewaDemoConfig(): EsewaConfig {
  return {
    test: true,
    productCode: ESEWA_TEST_PRODUCT_CODE,
    secretKey: ESEWA_TEST_SECRET_KEY,
    formUrl: ESEWA_TEST_FORM_URL,
    statusUrl: ESEWA_TEST_STATUS_URL,
  };
}

export function khaltiConfig(requestHost: string | null): KhaltiConfig | null {
  const m = mode(process.env.KHALTI_MODE);
  const secretKey = process.env.KHALTI_SECRET_KEY?.trim();
  if (!m || !secretKey) return null;
  const test = m === "test";
  if (test && !testAllowed(requestHost)) return null;
  return { test, secretKey, baseUrl: test ? "https://dev.khalti.com/api/v2/" : "https://khalti.com/api/v2/" };
}

// What the database checks before it will confirm a payment (0014_payments.sql).
export function confirmSecret(): string | null {
  return process.env.PAYMENT_CONFIRM_SECRET || null;
}

export type PaymentOptions = { esewa: boolean; khalti: boolean; test: boolean; demo: boolean };

// Which buttons the editor shows. Without the confirm secret a payment could not be recorded, so no real one
// does. The demo records nothing, so it needs no secret; it stands alone, never beside a real button.
export function paymentOptions(requestHost: string | null): PaymentOptions {
  if (mode(process.env.ESEWA_MODE) === "test" && !testAllowed(requestHost)) {
    return { esewa: false, khalti: false, test: false, demo: true };
  }
  const ready = confirmSecret() !== null;
  const esewa = ready ? esewaConfig(requestHost) : null;
  const khalti = ready ? khaltiConfig(requestHost) : null;
  return { esewa: esewa !== null, khalti: khalti !== null, test: Boolean(esewa?.test || khalti?.test), demo: false };
}
