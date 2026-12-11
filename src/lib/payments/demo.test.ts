import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as back } from "../../app/api/payments/esewa/demo/[w]/[r]/route";
import { startEsewaDemo } from "../../app/dashboard/w/[subdomain]/payment-actions";
import { PremiumUnlock, type PaymentProps } from "../../app/dashboard/w/[subdomain]/premium-unlock";
import { createSupabasePublicClient, createSupabaseServerClient } from "../supabase/server";
import { ESEWA_TEST_SECRET_KEY } from "./config";
import { sign } from "./esewa";

const HOST = "nimto.example.com";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "nimto.example.com" }) }));
vi.mock("../supabase/server", () => ({ createSupabaseServerClient: vi.fn(), createSupabasePublicClient: vi.fn() }));
// The real success route imports with "@/", which vitest does not resolve: point those at the real modules.
vi.mock("@/lib/payments/config", async () => await import("./config"));
vi.mock("@/lib/payments/esewa", async () => await import("./esewa"));
vi.mock("@/lib/payments/settle", async () => await import("./settle"));

// Only the button style is needed, and the real file imports with "@/".
vi.mock("../../app/dashboard/w/[subdomain]/autosave", () => ({ smallButton: "" }));

const WID = "11111111-1111-4111-8111-111111111111";

function database({ user = { id: "u1" } as object | null, member = true, subdomain = "asha-bikash" as string | null } = {}) {
  const rpc = vi.fn<(fn: string, args?: unknown) => Promise<unknown>>(async () => ({ data: member, error: null }));
  const eq = vi.fn<(column: string, value: unknown) => unknown>(() => ({ maybeSingle: async () => ({ data: { subdomain }, error: null }) }));
  // Only these: a write (insert, update, delete) would throw.
  const from = vi.fn<(table: string) => unknown>(() => ({ select: () => ({ eq }) }));
  const client = { rpc, from, auth: { getUser: async () => ({ data: { user } }) } } as never;
  vi.mocked(createSupabaseServerClient).mockResolvedValue(client);
  return { rpc, from, eq };
}
const untouched = () => {
  expect(createSupabaseServerClient).not.toHaveBeenCalled();
  expect(createSupabasePublicClient).not.toHaveBeenCalled();
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubEnv("NEXT_PUBLIC_APP_HOST", HOST);
  for (const name of ["PAYMENT_CONFIRM_SECRET", "PAYMENT_ALLOW_TEST", "ESEWA_MODE", "ESEWA_SECRET_KEY", "ESEWA_PRODUCT_CODE", "KHALTI_SECRET_KEY", "KHALTI_MODE"]) {
    vi.stubEnv(name, "");
  }
  vi.stubGlobal("fetch", () => {
    throw new Error("no network in tests");
  });
  vi.mocked(createSupabaseServerClient).mockReset();
  vi.mocked(createSupabasePublicClient).mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("startEsewaDemo", () => {
  it("sends a member to eSewa's test page, writing nothing", async () => {
    // Keys left in the settings must not be used.
    vi.stubEnv("ESEWA_SECRET_KEY", "some-other-key");
    vi.stubEnv("ESEWA_PRODUCT_CODE", "NP-SHOP");
    const db = database();
    const res = await startEsewaDemo(WID);
    if (!res.ok) throw new Error(res.error);
    expect(res.url).toBe("https://rc-epay.esewa.com.np/api/epay/main/v2/form");
    const { fields } = res;
    expect(fields).toMatchObject({
      total_amount: "1499",
      product_code: "EPAYTEST",
      success_url: `https://${HOST}/api/payments/esewa/demo/asha-bikash/done`,
      failure_url: `https://${HOST}/api/payments/esewa/demo/asha-bikash/cancelled`,
    });
    expect(fields.transaction_uuid).toMatch(/^demo-[0-9a-f-]{36}$/);
    const signed = `total_amount=1499,transaction_uuid=${fields.transaction_uuid},product_code=EPAYTEST`;
    expect(fields.signature).toBe(await sign(signed, ESEWA_TEST_SECRET_KEY));
    expect(db.rpc.mock.calls).toEqual([["is_wedding_member", { wid: WID }]]);
    expect(db.from.mock.calls).toEqual([["weddings"]]);
    expect(db.eq).toHaveBeenCalledWith("id", WID);
  });

  it("refuses someone signed out", async () => {
    const db = database({ user: null });
    expect(await startEsewaDemo(WID)).toMatchObject({ ok: false });
    expect(db.rpc).not.toHaveBeenCalled();
    expect(db.from).not.toHaveBeenCalled();
  });

  it("refuses someone who is not the wedding's member", async () => {
    const db = database({ member: false });
    expect(await startEsewaDemo(WID)).toMatchObject({ ok: false });
    expect(db.from).not.toHaveBeenCalled();
  });

  it("refuses an id that is not a uuid, and a wedding with no usable address", async () => {
    database();
    expect(await startEsewaDemo("asha-bikash")).toMatchObject({ ok: false });
    untouched();
    database({ subdomain: null });
    expect(await startEsewaDemo(WID)).toMatchObject({ ok: false });
  });

  it.each([
    ["staging", "PAYMENT_ALLOW_TEST", "1"],
    ["live", "ESEWA_MODE", "live"],
    ["off", "ESEWA_MODE", "off"],
  ])("refuses where there is no demo (%s)", async (_name, key, value) => {
    vi.stubEnv(key, value);
    database();
    expect(await startEsewaDemo(WID)).toMatchObject({ ok: false });
    untouched();
  });
});

describe("the demo's way back", () => {
  const open = (w: string, r: string, query = "") =>
    back(new Request(`https://evil.com/api/payments/esewa/demo/x/y${query}`, { headers: { host: "evil.com" } }), {
      params: Promise.resolve({ w, r }),
    });

  it.each([
    ["done", "demo"],
    ["cancelled", "demo-cancelled"],
  ])("goes to the editor after %s, ignoring the query and the Host header", async (r, result) => {
    const res = await open("asha-bikash", r, "?data=abc&w=other&payment=ok");
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`https://${HOST}/dashboard/w/asha-bikash?payment=${result}#premium`);
    expect(res.headers.get("cache-control")).toBe("no-store");
    untouched();
  });

  it.each([
    ["//evil.com", "done"],
    ["%2F%2Fevil.com", "done"],
    ["..", "done"],
    ["asha?payment=ok", "done"],
    ["asha#premium", "done"],
    ["Asha-Bikash", "done"],
    ["asha-bikash", "ok"],
    ["asha-bikash", "toString"],
    ["asha-bikash", "__proto__"],
  ])("goes to the dashboard for %s / %s", async (w, r) => {
    const res = await open(w, r);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`https://${HOST}/dashboard`);
    expect(res.headers.get("cache-control")).toBe("no-store");
    untouched();
  });
});

describe("a demo payment shown to the real success route", () => {
  it("is a 404 on the live site, with no database call", async () => {
    vi.stubEnv("PAYMENT_CONFIRM_SECRET", "confirm-secret");
    const { GET: success } = await import("../../app/api/payments/esewa/success/route");
    const body: Record<string, string> = {
      status: "COMPLETE",
      total_amount: "1499",
      transaction_uuid: "demo-22222222-2222-4222-8222-222222222222",
      product_code: "EPAYTEST",
      signed_field_names: "status,total_amount,transaction_uuid,product_code",
    };
    const message = body.signed_field_names.split(",").map((n) => `${n}=${body[n]}`).join(",");
    const data = btoa(JSON.stringify({ ...body, signature: await sign(message, ESEWA_TEST_SECRET_KEY) }));
    const url = `https://${HOST}/api/payments/esewa/success?data=${encodeURIComponent(data)}`;
    const res = await success(new Request(url, { headers: { host: HOST } }));
    expect(res.status).toBe(404);
    untouched();
  });
});

describe("the premium box", () => {
  const OFF = { esewa: false, khalti: false, test: false, demo: false };
  const html = (payment: PaymentProps, isPaid = false) => renderToStaticMarkup(createElement(PremiumUnlock, { weddingId: WID, isPaid, payment }));

  it("says it is a test before anyone pays", () => {
    const out = html({ ...OFF, demo: true });
    expect(out).toContain("Try eSewa (test)");
    expect(out).toContain("premium stays locked");
    expect(out).not.toContain("Pay with");
  });

  it.each([
    ["demo", "That was a test payment. Nothing was charged"],
    ["demo-cancelled", "Test payment cancelled. Nothing was charged."],
  ])("never calls %s a success", (result, message) => {
    const out = html({ ...OFF, demo: true, result });
    expect(out).toContain(message);
    expect(out).not.toMatch(/successful|are unlocked/);
    expect(html({ ...OFF, demo: true, result }, true)).toBe("");
  });

  it("is hidden with nothing to offer", () => {
    expect(html(OFF)).toBe("");
  });
});
