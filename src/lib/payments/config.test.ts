import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ESEWA_TEST_SECRET_KEY, esewaConfig, esewaDemoConfig, isLocalHost, khaltiConfig, paymentOptions } from "./config";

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
    expect(paymentOptions(HOST)).toEqual({ esewa: false, khalti: false, test: false, demo: false });
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s");
    expect(paymentOptions(HOST)).toEqual({ esewa: true, khalti: true, test: true, demo: false });
    vi.stubEnv("KHALTI_SECRET_KEY", "");
    expect(paymentOptions(HOST).khalti).toBe(false);
  });
});

describe("where test mode is allowed", () => {
  // Away from where test mode is allowed, eSewa in test mode is the demo: no real button.
  const DEMO = { esewa: false, khalti: false, test: false, demo: true };
  const ON = { esewa: true, khalti: true, test: true, demo: false };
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
    expect(paymentOptions(PROD)).toEqual(DEMO);
    vi.stubEnv("ESEWA_MODE", "test");
    vi.stubEnv("KHALTI_MODE", "test");
    expect(paymentOptions(PROD)).toEqual(DEMO);
    expect(paymentOptions(HOST)).toEqual(DEMO);
  });

  it("needs both the built-in address and the request to be local", () => {
    expect(paymentOptions(HOST)).toEqual(ON);
    // A build made with a localhost value, then deployed.
    for (const host of [PROD, "localhost.evil.com", "evil.com@localhost", null]) {
      expect(paymentOptions(host), String(host)).toEqual(DEMO);
    }
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", "localhost.nimto.app");
    expect(paymentOptions(HOST)).toEqual(DEMO);
  });

  it("is allowed anywhere only by PAYMENT_ALLOW_TEST=1", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", PROD);
    vi.stubEnv("PAYMENT_ALLOW_TEST", "true");
    expect(paymentOptions(PROD)).toEqual(DEMO);
    vi.stubEnv("PAYMENT_ALLOW_TEST", "1");
    expect(paymentOptions(PROD)).toEqual(ON);
  });

  it("does not hold back live mode", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_HOST", PROD);
    vi.stubEnv("ESEWA_MODE", "live");
    vi.stubEnv("ESEWA_PRODUCT_CODE", "NP-SHOP");
    vi.stubEnv("ESEWA_SECRET_KEY", "live-key");
    vi.stubEnv("KHALTI_MODE", "live");
    expect(paymentOptions(PROD)).toEqual({ esewa: true, khalti: true, test: false, demo: false });
  });
});

describe("eSewa demo mode", () => {
  const live = () => {
    vi.stubEnv("ESEWA_MODE", "live");
    vi.stubEnv("ESEWA_PRODUCT_CODE", "NP-SHOP");
    vi.stubEnv("ESEWA_SECRET_KEY", "live-key");
  };
  const onProd = () => vi.stubEnv("NEXT_PUBLIC_APP_HOST", PROD);

  it.each([
    ["localhost with the secret", () => vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s"), HOST, { esewa: true, test: true, demo: false }],
    ["localhost without the secret", () => {}, HOST, { esewa: false, test: false, demo: false }],
    ["live site, no keys", onProd, PROD, { esewa: false, test: false, demo: true }],
    ["live site, ESEWA_MODE=test", () => (onProd(), vi.stubEnv("ESEWA_MODE", "test")), PROD, { esewa: false, test: false, demo: true }],
    ["live site, live keys", () => (onProd(), live(), vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s")), PROD, { esewa: true, test: false, demo: false }],
    ["live site, live without keys", () => (onProd(), vi.stubEnv("ESEWA_MODE", "live")), PROD, { esewa: false, test: false, demo: false }],
    ["PAYMENT_ALLOW_TEST=1", () => (onProd(), vi.stubEnv("PAYMENT_ALLOW_TEST", "1"), vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s")), PROD, { esewa: true, test: true, demo: false }],
    ["ESEWA_MODE=off", () => (onProd(), vi.stubEnv("ESEWA_MODE", "off"), vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s")), PROD, { esewa: false, test: false, demo: false }],
    ["ESEWA_MODE=off on localhost", () => (vi.stubEnv("ESEWA_MODE", "off"), vi.stubEnv("PAYMENT_CONFIRM_SECRET", "s")), HOST, { esewa: false, test: false, demo: false }],
  ])("%s", (_name, setUp, host, expected) => {
    setUp();
    expect(paymentOptions(host)).toEqual({ khalti: false, ...expected });
  });

  it("signs with the public sandbox values only", () => {
    live();
    expect(esewaDemoConfig()).toMatchObject({
      test: true,
      productCode: "EPAYTEST",
      secretKey: ESEWA_TEST_SECRET_KEY,
      formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    });
  });
});
