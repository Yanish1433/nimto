import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabasePublicClient, createSupabaseServerClient } from "../supabase/server";
import { startEsewaPayment, startKhaltiPayment } from "../../app/dashboard/w/[subdomain]/payment-actions";
import { settle } from "./settle";
import type { PaymentRow } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("../supabase/server", () => ({ createSupabaseServerClient: vi.fn(), createSupabasePublicClient: vi.fn() }));

const REF = "11111111-1111-4111-8111-111111111111";
const row: PaymentRow = { ref: REF, provider: "esewa", provider_ref: null, amount: 149900, status: "pending", subdomain: "asha-bikash" };
const complete = { status: "COMPLETE", product_code: "EPAYTEST", transaction_uuid: REF, total_amount: 1499.0, ref_id: "X" };

type Rpc = { data?: unknown; error?: { code: string; message: string } | null };
function database(answers: Record<string, Rpc>, user: object | null = { id: "u1" }) {
  const rpc = vi.fn<(fn: string, args?: unknown) => Promise<unknown>>(async (fn) => ({ data: null, error: null, ...answers[fn] }));
  const client = { rpc, auth: { getUser: async () => ({ data: { user } }) } } as never;
  vi.mocked(createSupabasePublicClient).mockReturnValue(client);
  vi.mocked(createSupabaseServerClient).mockResolvedValue(client);
  return rpc;
}
const provider = (body: object) => vi.stubGlobal("fetch", async () => Response.json(body));
const called = (rpc: ReturnType<typeof database>) => rpc.mock.calls.map((c) => c[0]);

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubEnv("NEXT_PUBLIC_APP_HOST", "nimto.example.com");
  vi.stubEnv("PAYMENT_CONFIRM_SECRET", "confirm-secret");
  vi.stubEnv("ESEWA_MODE", "");
  vi.stubEnv("ESEWA_SECRET_KEY", "");
  vi.stubEnv("ESEWA_PRODUCT_CODE", "");
  vi.stubEnv("KHALTI_SECRET_KEY", "");
  vi.stubGlobal("fetch", () => {
    throw new Error("no network in tests");
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("settle", () => {
  it("confirms a completed payment with the row's own values and returns to its wedding", async () => {
    const rpc = database({ get_payment: { data: row }, confirm_payment: { data: true } });
    provider(complete);
    const res = await settle(REF);
    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toBe("https://nimto.example.com/dashboard/w/asha-bikash?payment=ok#premium");
    expect(rpc.mock.calls[1]).toEqual([
      "confirm_payment",
      expect.objectContaining({ p_ref: REF, p_provider: "esewa", p_amount: 149900, p_secret: "confirm-secret" }),
    ]);
  });

  it("confirms nothing when the provider says otherwise", async () => {
    for (const [status, result] of [["NOT_FOUND", "cancelled"], ["FULL_REFUND", "failed"], ["PENDING", `pending&ref=${REF}`]]) {
      const rpc = database({ get_payment: { data: row } });
      provider({ ...complete, status });
      expect((await settle(REF)).headers.get("Location")).toContain(`?payment=${result}#premium`);
      expect(called(rpc)).toEqual(["get_payment"]);
    }
  });

  it("does not ask again about a paid payment", async () => {
    const rpc = database({ get_payment: { data: { ...row, status: "paid" } } });
    expect((await settle(REF)).headers.get("Location")).toContain("payment=ok");
    expect(called(rpc)).toEqual(["get_payment"]);
  });

  it("says pending when the money arrived but could not be recorded", async () => {
    database({ get_payment: { data: row }, confirm_payment: { error: { code: "XX000", message: "down" } } });
    provider(complete);
    expect((await settle(REF)).headers.get("Location")).toContain("payment=pending");
  });

  it("shows the plain page, with no redirect, for an unknown payment or an unready database", async () => {
    database({ get_payment: { data: null } });
    expect((await settle(REF)).status).toBe(404);
    database({ get_payment: { error: { code: "PGRST202", message: "function not found" } } });
    expect((await settle(REF)).status).toBe(503);
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "");
    expect((await settle(REF)).status).toBe(503);
  });
});

describe("starting a payment", () => {
  const WID = "22222222-2222-4222-8222-222222222222";
  const started = { start_payment: { data: { ref: REF, amount: 149900 } } };

  it("builds the signed eSewa form, with our own return addresses", async () => {
    database(started);
    const res = await startEsewaPayment(WID);
    expect(res).toMatchObject({
      ok: true,
      url: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
      fields: {
        total_amount: "1499",
        success_url: "https://nimto.example.com/api/payments/esewa/success",
        failure_url: `https://nimto.example.com/api/payments/check/${REF}`,
      },
    });
  });

  it("starts nothing signed out, unconfigured, or without Khalti's key", async () => {
    let rpc = database(started, null);
    expect(await startEsewaPayment(WID)).toMatchObject({ ok: false });
    expect(await startKhaltiPayment(WID)).toMatchObject({ ok: false });
    expect(rpc).not.toHaveBeenCalled();
    rpc = database(started);
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "");
    expect(await startEsewaPayment(WID)).toMatchObject({ ok: false });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("says who may pay when the database refuses", async () => {
    database({ start_payment: { error: { code: "42501", message: "no" } } });
    expect(await startEsewaPayment(WID)).toEqual({ ok: false, error: "Only the wedding's owner can pay for it." });
  });

  it("stores Khalti's pidx before sending anyone to pay", async () => {
    vi.stubEnv("KHALTI_SECRET_KEY", "k");
    provider({ pidx: "PIDX1", payment_url: "https://test-pay.khalti.com/?pidx=PIDX1" });
    const rpc = database(started);
    expect(await startKhaltiPayment(WID)).toEqual({ ok: true, url: "https://test-pay.khalti.com/?pidx=PIDX1" });
    expect(rpc.mock.calls[1]).toEqual(["set_payment_provider_ref", { p_ref: REF, p_provider_ref: "PIDX1", p_secret: "confirm-secret" }]);
    database({ ...started, set_payment_provider_ref: { error: { code: "XX000", message: "down" } } });
    expect(await startKhaltiPayment(WID)).toMatchObject({ ok: false });
  });
});
