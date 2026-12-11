import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRICE_PAISA, PRICE_RS } from "./price";

describe("price", () => {
  it("is Rs 1499, and the database charges the same", () => {
    expect(PRICE_RS).toBe(1499);
    const sql = readFileSync(new URL("../../../supabase/migrations/0014_payments.sql", import.meta.url), "utf8");
    const price = /price constant int := (\d+);/.exec(sql);
    expect(Number(price?.[1])).toBe(PRICE_PAISA);
  });
});
