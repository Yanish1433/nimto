// Payment settings, from server-only variables (never NEXT_PUBLIC_). Secrets come from Worker secrets or
// .dev.vars; scripts/deploy-guard.mjs refuses them in .env* files, which the build would compile in.
import "server-only";

export type EsewaConfig = { test: boolean; productCode: string; secretKey: string; formUrl: string; statusUrl: string };
export type KhaltiConfig = { test: boolean; secretKey: string; baseUrl: string };

// eSewa's own published sandbox values (developer.esewa.com.np/pages/Epay): public, safe to commit.
export const ESEWA_TEST_PRODUCT_CODE = "EPAYTEST";
export const ESEWA_TEST_SECRET_KEY = "8gBm/:&EnhH.1/q";

// Unset means test. Anything but "test" or "live" is a mistake, and turns that provider off.
function mode(value: string | undefined): "test" | "live" | null {
  const m = value?.trim() || "test";
  return m === "test" || m === "live" ? m : null;
}

export function esewaConfig(): EsewaConfig | null {
  const m = mode(process.env.ESEWA_MODE);
  if (!m) return null;
  const test = m === "test";
  // Live has no fallback: without its own code and key it is off, never signed with the public test key.
  const productCode = process.env.ESEWA_PRODUCT_CODE || (test ? ESEWA_TEST_PRODUCT_CODE : "");
  const secretKey = process.env.ESEWA_SECRET_KEY || (test ? ESEWA_TEST_SECRET_KEY : "");
  if (!productCode || !secretKey) return null;
  return {
    test,
    productCode,
    secretKey,
    formUrl: test ? "https://rc-epay.esewa.com.np/api/epay/main/v2/form" : "https://epay.esewa.com.np/api/epay/main/v2/form",
    statusUrl: test ? "https://rc.esewa.com.np/api/epay/transaction/status/" : "https://esewa.com.np/api/epay/transaction/status/",
  };
}

export function khaltiConfig(): KhaltiConfig | null {
  const m = mode(process.env.KHALTI_MODE);
  const secretKey = process.env.KHALTI_SECRET_KEY?.trim();
  if (!m || !secretKey) return null;
  const test = m === "test";
  return { test, secretKey, baseUrl: test ? "https://dev.khalti.com/api/v2/" : "https://khalti.com/api/v2/" };
}

// What the database checks before it will confirm a payment (0014_payments.sql).
export function confirmSecret(): string | null {
  return process.env.PAYMENT_CONFIRM_SECRET || null;
}

export type PaymentOptions = { esewa: boolean; khalti: boolean; test: boolean };

// Which buttons the editor shows. Without the confirm secret a payment could not be recorded, so none do.
export function paymentOptions(): PaymentOptions {
  const ready = confirmSecret() !== null;
  const esewa = ready ? esewaConfig() : null;
  const khalti = ready ? khaltiConfig() : null;
  return { esewa: esewa !== null, khalti: khalti !== null, test: Boolean(esewa?.test || khalti?.test) };
}
