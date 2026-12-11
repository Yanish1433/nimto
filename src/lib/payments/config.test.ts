import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { esewaConfig, khaltiConfig, paymentOptions } from "./config";

vi.mock("server-only", () => ({}));

const KEYS = ["ESEWA_MODE", "ESEWA_SECRET_KEY", "ESEWA_PRODUCT_CODE", "KHALTI_MODE", "KHALTI_SECRET_KEY", "PAYMENT_CONFIRM_SECRET"];
beforeEach(() => KEYS.forEach((k) => vi.stubEnv(k, "")));
afterEach(() => vi.unstubAllEnvs());

describe("payment config", () => {
  it("defaults eSewa to its public test values", () => {
    expect(esewaConfig()).toMatchObject({ test: true, productCode: "EPAYTEST", formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form" });
  });

  it("never signs live payments with the test key", () => {
    vi.stubEnv("ESEWA_MODE", "live");
    expect(esewaConfig()).toBeNull();
    vi.stubEnv("ESEWA_PRODUCT_CODE", "NP-SHOP");
    expect(esewaConfig()).toBeNull();
    vi.stubEnv("ESEWA_SECRET_KEY", "live-key");
    expect(esewaConfig()).toMatchObject({ test: false, secretKey: "live-key", formUrl: "https://epay.esewa.com.np/api/epay/main/v2/form" });
    vi.stubEnv("ESEWA_MODE", "Live!");
    expect(esewaConfig()).toBeNull();
  });

  it("has no Khalti without a key", () => {
    expect(khaltiConfig()).toBeNull();
    vi.stubEnv("KHALTI_SECRET_KEY", "k");
    expect(khaltiConfig()).toMatchObject({ baseUrl: "https://dev.khalti.com/api/v2/" });
  });

  it("offers nothing until the confirm secret is set", () => {
    vi.stubEnv("KHALTI_SECRET_KEY", "k");
    expect(paymentOptions()).toEqual({ esewa: false, khalti: false, test: false });
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s");
    expect(paymentOptions()).toEqual({ esewa: true, khalti: true, test: true });
    vi.stubEnv("KHALTI_SECRET_KEY", "");
    expect(paymentOptions().khalti).toBe(false);
  });
});
