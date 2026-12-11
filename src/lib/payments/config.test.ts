import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { esewaConfig, isLocalHost, khaltiConfig, paymentOptions } from "./config";

vi.mock("server-only", () => ({}));

const KEYS = ["ESEWA_MODE", "ESEWA_SECRET_KEY", "ESEWA_PRODUCT_CODE", "KHALTI_MODE", "KHALTI_SECRET_KEY", "PAYMENT_CONFIRM_SECRET", "PAYMENT_ALLOW_TEST"];
const HOST = "localhost:3000";
const PROD = "nimto.example.com";
beforeEach(() => {
  KEYS.forEach((k) => vi.stubEnv(k, ""));
  vi.stubEnv("NEXT_PUBLIC_APP_HOST", HOST);
});
afterEach(() => vi.unstubAllEnvs());

describe("payment config", () => {
  it("defaults eSewa to its public test values", () => {
    expect(esewaConfig(HOST)).toMatchObject({ test: true, productCode: "EPAYTEST", formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form" });
  });

  it("never signs live payments with the test key", () => {
    vi.stubEnv("ESEWA_MODE", "live");
    expect(esewaConfig(HOST)).toBeNull();
    vi.stubEnv("ESEWA_PRODUCT_CODE", "NP-SHOP");
    expect(esewaConfig(HOST)).toBeNull();
    vi.stubEnv("ESEWA_SECRET_KEY", "live-key");
    expect(esewaConfig(HOST)).toMatchObject({ test: false, secretKey: "live-key", formUrl: "https://epay.esewa.com.np/api/epay/main/v2/form" });
    vi.stubEnv("ESEWA_MODE", "Live!");
    expect(esewaConfig(HOST)).toBeNull();
  });

  it("has no Khalti without a key", () => {
    expect(khaltiConfig(HOST)).toBeNull();
    vi.stubEnv("KHALTI_SECRET_KEY", "k");
    expect(khaltiConfig(HOST)).toMatchObject({ baseUrl: "https://dev.khalti.com/api/v2/" });
  });

  it("offers nothing until the confirm secret is set", () => {
    vi.stubEnv("KHALTI_SECRET_KEY", "k");
    expect(paymentOptions(HOST)).toEqual({ esewa: false, khalti: false, test: false });
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s");
    expect(paymentOptions(HOST)).toEqual({ esewa: true, khalti: true, test: true });
    vi.stubEnv("KHALTI_SECRET_KEY", "");
    expect(paymentOptions(HOST).khalti).toBe(false);
  });
});

describe("where test mode is allowed", () => {
  const OFF = { esewa: false, khalti: false, test: false };
  const ON = { esewa: true, khalti: true, test: true };
  beforeEach(() => {
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s");
    vi.stubEnv("KHALTI_SECRET_KEY", "k");
  });

  it("knows localhost from its lookalikes", () => {
    for (const url of ["http://localhost", "http://localhost:3000", "https://127.0.0.1:8787", "http://[::1]:3000"]) {
      expect(isLocalHost(url), url).toBe(true);
    }
    for (const url of [
      "https://localhost.evil.com",
      "https://localhost.nimto.app",
      "https://localhost-nimto.app",
      "https://mylocalhost",
      "https://127.0.0.1.nip.io",
      "https://localhost@evil.com",
      "https://nimto.example.com/localhost",
      "localhost:3000",
      "",
    ]) {
      expect(isLocalHost(url), url).toBe(false);
    }
  });

  it("is off on a production host with the mode unset or set to test", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", PROD);
    expect(paymentOptions(PROD)).toEqual(OFF);
    vi.stubEnv("ESEWA_MODE", "test");
    vi.stubEnv("KHALTI_MODE", "test");
    expect(paymentOptions(PROD)).toEqual(OFF);
    expect(paymentOptions(HOST)).toEqual(OFF);
  });

  it("needs both the built-in address and the request to be local", () => {
    expect(paymentOptions(HOST)).toEqual(ON);
    // A build made with a localhost value, then deployed.
    for (const host of [PROD, "localhost.evil.com", "evil.com@localhost", null]) {
      expect(paymentOptions(host), String(host)).toEqual(OFF);
    }
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", "localhost.nimto.app");
    expect(paymentOptions(HOST)).toEqual(OFF);
  });

  it("is allowed anywhere only by PAYMENT_ALLOW_TEST=1", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", PROD);
    vi.stubEnv("PAYMENT_ALLOW_TEST", "true");
    expect(paymentOptions(PROD)).toEqual(OFF);
    vi.stubEnv("PAYMENT_ALLOW_TEST", "1");
    expect(paymentOptions(PROD)).toEqual(ON);
  });

  it("does not hold back live mode", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", PROD);
    vi.stubEnv("ESEWA_MODE", "live");
    vi.stubEnv("ESEWA_PRODUCT_CODE", "NP-SHOP");
    vi.stubEnv("ESEWA_SECRET_KEY", "live-key");
    vi.stubEnv("KHALTI_MODE", "live");
    expect(paymentOptions(PROD)).toEqual({ esewa: true, khalti: true, test: false });
  });
});
