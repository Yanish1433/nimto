import { afterEach, describe, expect, it, vi } from "vitest";
import { checkKhalti, initiateKhalti } from "./khalti";
import type { KhaltiConfig } from "./config";
import type { PaymentRow } from "./types";

const cfg: KhaltiConfig = { test: true, secretKey: "test-key", baseUrl: "https://dev.khalti.com/api/v2/" };
const row: PaymentRow = { ref: "r1", provider: "khalti", provider_ref: "PIDX1", amount: 149900, status: "pending", live: false, subdomain: "a-b" };
const completed = { pidx: "PIDX1", total_amount: 149900, status: "Completed", transaction_id: "T1", fee: 0, refunded: false };

const answer = (body: object, status = 200) => {
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

describe("Khalti initiate", () => {
  const urls = { return: "https://app/return", website: "https://app" };

  it("posts the amount in paisa with the Key header", async () => {
    const fetch = answer({ pidx: "PIDX1", payment_url: "https://test-pay.khalti.com/?pidx=PIDX1" });
    expect(await initiateKhalti(cfg, { ref: "r1", amount: 149900 }, urls)).toEqual({
      pidx: "PIDX1",
      url: "https://test-pay.khalti.com/?pidx=PIDX1",
    });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://dev.khalti.com/api/v2/epayment/initiate/");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Key test-key");
    expect(JSON.parse(init?.body as string)).toMatchObject({ amount: 149900, purchase_order_id: "r1", return_url: urls.return });
  });

  it("gives null on an error, or a payment page that is not Khalti's", async () => {
    answer({ detail: "Invalid token." }, 401);
    expect(await initiateKhalti(cfg, row, urls)).toBeNull();
    answer({ pidx: "P", payment_url: "https://khalti.com.evil.example/?pidx=P" });
    expect(await initiateKhalti(cfg, row, urls)).toBeNull();
  });
});

describe("Khalti lookup", () => {
  it("pays only a Completed lookup of our pidx for the full amount", async () => {
    const fetch = answer(completed);
    expect((await checkKhalti(cfg, row)).state).toBe("paid");
    expect(JSON.parse(fetch.mock.calls[0][1]?.body as string)).toEqual({ pidx: "PIDX1" });
    for (const over of [{ total_amount: 1000 }, { total_amount: "149900" }, { pidx: "OTHER" }, { refunded: true }]) {
      answer({ ...completed, ...over });
      expect((await checkKhalti(cfg, row)).state).toBe("failed");
    }
  });

  it("maps the other statuses, including the ones sent with HTTP 400", async () => {
    const cases: [string, number, string][] = [
      ["Pending", 200, "pending"],
      ["Initiated", 200, "pending"],
      ["Refunded", 200, "failed"],
      ["Partially Refunded", 200, "failed"],
      ["Expired", 400, "failed"],
      ["User canceled", 400, "cancelled"],
    ];
    for (const [status, http, state] of cases) {
      answer({ ...completed, status }, http);
      expect((await checkKhalti(cfg, row)).state).toBe(state);
    }
  });

  it("calls an error or timeout pending, and never looks up a row without a pidx", async () => {
    answer({ detail: "Not found.", error_key: "validation_error" }, 404);
    expect((await checkKhalti(cfg, row)).state).toBe("pending");
    const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => {
      throw new DOMException("timed out", "TimeoutError");
    });
    vi.stubGlobal("fetch", fetch);
    expect((await checkKhalti(cfg, row)).state).toBe("pending");
    fetch.mockClear();
    expect((await checkKhalti(cfg, { ...row, provider_ref: null })).state).toBe("failed");
    expect(fetch).not.toHaveBeenCalled();
  });
});
