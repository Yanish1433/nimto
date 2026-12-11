import { afterEach, describe, expect, it, vi } from "vitest";
import { checkEsewa, esewaForm, readEsewaResponse, sign, toPaisa } from "./esewa";
import type { EsewaConfig } from "./config";
import type { PaymentRow } from "./types";

const cfg: EsewaConfig = {
  test: true,
  productCode: "EPAYTEST",
  secretKey: "8gBm/:&EnhH.1/q",
  formUrl: "https://form.example",
  statusUrl: "https://status.example/",
};
const REF = "11111111-1111-4111-8111-111111111111";
const row: PaymentRow = { ref: REF, provider: "esewa", provider_ref: null, amount: 149900, status: "pending", live: false, subdomain: "a-b" };

// A success redirect's data, signed the way eSewa's docs describe.
async function response(over: Record<string, string> = {}, key = cfg.secretKey) {
  const body: Record<string, string> = {
    transaction_code: "0LD5CEH",
    status: "COMPLETE",
    total_amount: "1,499.0",
    transaction_uuid: REF,
    product_code: "EPAYTEST",
    signed_field_names: "transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names",
    ...over,
  };
  body.signature = await sign(body.signed_field_names.split(",").map((n) => `${n}=${body[n]}`).join(","), key);
  return body;
}
const encode = (body: object) => btoa(JSON.stringify(body));

afterEach(() => vi.unstubAllGlobals());

describe("eSewa signature", () => {
  // The docs' printed sample signatures do not match their printed test key, so these vectors were made
  // with Node's HMAC (an independent implementation) from the docs' sample message and key.
  it("is HMAC-SHA256 in base64", async () => {
    expect(await sign("total_amount=100,transaction_uuid=11-201-13,product_code=EPAYTEST", cfg.secretKey)).toBe(
      "5DZywcrTKD0gia/rsSMcrRHmJl+4Tbol6S+lWgdJ94E=",
    );
  });

  it("signs the three request fields in order, and posts every field the docs require", async () => {
    const { url, fields } = await esewaForm(cfg, { ref: REF, amount: 149900 }, { success: "https://s", failure: "https://f" });
    expect(url).toBe(cfg.formUrl);
    expect(fields).toMatchObject({ amount: "1499", total_amount: "1499", tax_amount: "0", transaction_uuid: REF, product_code: "EPAYTEST" });
    expect(fields.signature).toBe(await sign(`total_amount=1499,transaction_uuid=${REF},product_code=EPAYTEST`, cfg.secretKey));
    expect(JSON.stringify(fields)).not.toContain(cfg.secretKey);
  });
});

describe("eSewa success response", () => {
  it("gives the payment's reference when the signature is good", async () => {
    expect(await readEsewaResponse(encode(await response()), cfg)).toBe(REF);
  });

  it("survives a + that arrived as a space", async () => {
    const data = encode(await response({ transaction_code: ">>>>>>" }));
    expect(data).toContain("+");
    expect(await readEsewaResponse(data.replaceAll("+", " "), cfg)).toBe(REF);
  });

  it("refuses a changed value, another key, another merchant, unsigned fields and rubbish", async () => {
    const good = await response();
    const bad = [
      { ...good, total_amount: "1.0" },
      { ...good, transaction_uuid: "22222222-2222-4222-8222-222222222222" },
      { ...good, signature: "AAAA" },
      await response({}, "someone-elses-key"),
      await response({ product_code: "OTHER" }),
      await response({ signed_field_names: "status" }),
    ];
    for (const body of bad) expect(await readEsewaResponse(encode(body), cfg)).toBeNull();
    for (const data of ["", "not base64 %%%", btoa("not json"), btoa("null")]) expect(await readEsewaResponse(data, cfg)).toBeNull();
  });
});

describe("eSewa status check", () => {
  const answer = (body: object) => {
    const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => Response.json(body));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  const complete = { status: "COMPLETE", product_code: "EPAYTEST", transaction_uuid: REF, total_amount: 1499.0, ref_id: "0007G36" };

  it("asks about our reference and amount, with a timeout", async () => {
    const fetch = answer(complete);
    expect((await checkEsewa(cfg, row)).state).toBe("paid");
    expect(fetch.mock.calls[0][0]).toBe(`https://status.example/?product_code=EPAYTEST&total_amount=1499&transaction_uuid=${REF}`);
    expect(fetch.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("pays only when COMPLETE matches the code, reference and amount", async () => {
    for (const over of [{ product_code: "X" }, { transaction_uuid: "x" }, { total_amount: 1 }, { total_amount: null }]) {
      answer({ ...complete, ...over });
      expect((await checkEsewa(cfg, row)).state).toBe("failed");
    }
    answer({ ...complete, total_amount: "1,499.0" });
    expect((await checkEsewa(cfg, row)).state).toBe("paid");
  });

  it("maps the other answers", async () => {
    const cases = { PENDING: "pending", AMBIGUOUS: "pending", NOT_FOUND: "cancelled", CANCELED: "cancelled", FULL_REFUND: "failed", PARTIAL_REFUND: "failed" };
    for (const [status, state] of Object.entries(cases)) {
      answer({ ...complete, status });
      expect((await checkEsewa(cfg, row)).state).toBe(state);
    }
    answer({ code: 0, error_message: "Service is currently unavailable" });
    expect((await checkEsewa(cfg, row)).state).toBe("pending");
  });

  it("calls a timeout pending, not failed", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new DOMException("timed out", "TimeoutError");
    });
    expect(await checkEsewa(cfg, row)).toEqual({ state: "pending", raw: null });
  });

  it("reads eSewa's amount formats", () => {
    expect([toPaisa("1,499.0"), toPaisa("1499"), toPaisa(1499)]).toEqual([149900, 149900, 149900]);
    expect([toPaisa(""), toPaisa(undefined), toPaisa("abc")].every(Number.isNaN)).toBe(true);
  });
});
