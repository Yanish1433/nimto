import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import {
  addEvent,
  addSection,
  moveEvent,
  saveEventField,
  saveSectionField,
  saveWeddingContacts,
  saveWeddingDate,
  saveWeddingField,
  setWeddingStatus,
  setWeddingTemplate,
} from "./actions";

// The Supabase client is mocked: these tests never reach a real client or the network.
vi.mock("../../../../lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
const createClient = vi.mocked(createSupabaseServerClient);

const WID = "11111111-1111-4111-8111-111111111111";
const EID = "22222222-2222-4222-8222-222222222222";

type Call = { table: string; op: string; payload?: unknown; filters: [string, unknown][] };

// A stand-in for the query builder that records every write and answers `rows`.
function fakeClient({
  user = { id: "u1" } as object | null,
  rows = [{ id: WID }] as unknown[],
  error = null as object | null,
  rpcError = null as object | null,
} = {}) {
  const calls: Call[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user } }) },
    async rpc(fn: string, args: unknown) {
      calls.push({ table: fn, op: "rpc", payload: args, filters: [] });
      return { data: null, error: rpcError };
    },
    from(table: string) {
      const call: Call = { table, op: "select", filters: [] };
      calls.push(call);
      const q = {
        select: () => q,
        update: (payload: unknown) => ((call.op = "update"), (call.payload = payload), q),
        insert: (payload: unknown) => ((call.op = "insert"), (call.payload = payload), q),
        delete: () => ((call.op = "delete"), q),
        eq: (column: string, value: unknown) => (call.filters.push([column, value]), q),
        order: () => q,
        limit: () => q,
        single: async () => ({ data: rows[0], error }),
        maybeSingle: async () => ({ data: rows[0] ?? null, error }),
        then: (resolve: (v: unknown) => void) => resolve({ data: rows, error }),
      };
      return q;
    },
  };
  createClient.mockResolvedValue(client as never);
  return calls;
}

const writes = (calls: Call[]) => calls.filter((c) => c.op !== "select");

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", () => {
    throw new Error("no network in tests");
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  createClient.mockReset();
});

describe("editor Server Actions", () => {
  it("write only the one allowed column, by id", async () => {
    const calls = fakeClient();
    expect(await saveWeddingField(WID, "city", " Pokhara ")).toEqual({ ok: true });
    expect(writes(calls)).toEqual([{ table: "weddings", op: "update", payload: { city: "Pokhara" }, filters: [["id", WID]] }]);
  });

  it("save the Mangal card text as ordinary allow-listed columns", async () => {
    const calls = fakeClient();
    expect(await saveWeddingField(WID, "families_en", " Karki & Thapa Families ")).toEqual({ ok: true });
    expect(writes(calls)).toEqual([{ table: "weddings", op: "update", payload: { families_en: "Karki & Thapa Families" }, filters: [["id", WID]] }]);
    expect(await saveWeddingField(WID, "groom_parents_en", "x".repeat(161))).toMatchObject({ ok: false, retry: false });
  });

  it("save the contacts as one checked list, and refuse a bad one before writing", async () => {
    let calls = fakeClient();
    const contacts = [{ name: " Hari ", phone: "+977 9812345678" }];
    expect(await saveWeddingContacts(WID, contacts)).toEqual({ ok: true });
    expect(writes(calls)).toEqual([
      { table: "weddings", op: "update", payload: { contacts: [{ name: "Hari", phone: "+977 9812345678" }] }, filters: [["id", WID]] },
    ]);
    calls = fakeClient();
    expect(await saveWeddingContacts(WID, [{ name: "Hari", phone: "call me" }])).toMatchObject({ ok: false, retry: false });
    expect(await saveWeddingContacts(WID, "nope")).toMatchObject({ ok: false, retry: false });
    expect(writes(calls)).toEqual([]);
  });

  it("report the status a wedding save left the wedding in (a cleared name or date takes it offline)", async () => {
    let calls = fakeClient({ rows: [{ id: WID, status: "draft" }] });
    expect(await saveWeddingField(WID, "couple_first_en", "")).toEqual({ ok: true, status: "draft" });
    expect(writes(calls)).toEqual([{ table: "weddings", op: "update", payload: { couple_first_en: "" }, filters: [["id", WID]] }]);
    calls = fakeClient({ rows: [{ id: WID, status: "draft" }] });
    expect(await saveWeddingDate(WID, "")).toEqual({ ok: true, status: "draft" });
    expect(writes(calls)).toEqual([{ table: "weddings", op: "update", payload: { date_ad: null, date_bs: null }, filters: [["id", WID]] }]);
    fakeClient({ rows: [{ id: WID, status: "published" }] });
    expect(await saveWeddingField(WID, "city", "Pokhara")).toEqual({ ok: true, status: "published" });
  });

  it("never write is_paid, status, template, subdomain or id", async () => {
    for (const column of ["is_paid", "status", "template", "subdomain", "id"]) {
      const calls = fakeClient();
      const result = await saveWeddingField(WID, column, "x");
      expect(result).toEqual({ ok: false, error: "That field can't be changed here.", retry: false });
      expect(writes(calls)).toEqual([]);
    }
    for (const column of ["wedding_id", "sort", "id"]) {
      const calls = fakeClient();
      expect((await saveEventField(EID, column, WID)).ok).toBe(false);
      expect((await saveSectionField(EID, column, WID)).ok).toBe(false);
      expect(writes(calls)).toEqual([]);
    }
  });

  it("check the user with getUser before any write", async () => {
    const calls = fakeClient({ user: null });
    // Signed out is never retried on its own: the page asks the couple to sign in again.
    expect(await saveWeddingField(WID, "city", "Pokhara")).toEqual({
      ok: false,
      error: "You've been signed out. Sign in again; your text is still here.",
      retry: false,
      signedOut: true,
    });
    expect(writes(calls)).toEqual([]);
  });

  it("report a save that RLS matched to no row (someone else's wedding)", async () => {
    fakeClient({ rows: [] });
    expect(await saveWeddingField(WID, "city", "Pokhara")).toEqual({
      ok: false,
      error: "This isn't in your wedding any more. Reload the page.",
      retry: false,
    });
  });

  it("refuse a malformed id without asking the database", async () => {
    const calls = fakeClient();
    expect((await saveWeddingField("1 or 1=1", "city", "x")).ok).toBe(false);
    expect(calls).toEqual([]);
  });

  it("refuse a javascript: map link before the database", async () => {
    const calls = fakeClient();
    expect(await saveWeddingField(WID, "map_url", "javascript:alert(1)")).toMatchObject({ ok: false, retry: false });
    expect(await saveEventField(EID, "map_url", "javascript:alert(1)")).toMatchObject({ ok: false, retry: false });
    expect(writes(calls)).toEqual([]);
  });

  it("turn a database limit (23514) into a plain error, and other failures into a retry", async () => {
    fakeClient({ error: { code: "23514" } });
    expect(await saveSectionField(EID, "body_en", "x")).toMatchObject({ ok: false, retry: false });
    fakeClient({ error: { code: "57014" } });
    expect(await saveSectionField(EID, "body_en", "x")).toMatchObject({ ok: false, retry: true });
  });

  it("work out the BS date on the server from the AD date", async () => {
    const calls = fakeClient();
    expect(await saveWeddingDate(WID, "2027-04-22")).toEqual({ ok: true });
    expect(writes(calls)[0].payload).toEqual({ date_ad: "2027-04-22", date_bs: "2084-01-09" });
    expect(await saveWeddingDate(WID, "")).toEqual({ ok: true });
    expect(writes(calls)[1].payload).toEqual({ date_ad: null, date_bs: null });
    expect(await saveWeddingDate(WID, "1900-01-01")).toEqual({ ok: false, error: "Dates from 2000 to 2099 BS only", retry: false });
    expect(writes(calls)).toHaveLength(2);
  });

  it("add an event with only its name, wedding id and the next sort", async () => {
    const calls = fakeClient({ rows: [{ sort: 4, id: EID, name: "Janti" }] });
    expect((await addEvent(WID, "Janti")).ok).toBe(true);
    expect(writes(calls)).toEqual([{ table: "events", op: "insert", payload: { name: "Janti", wedding_id: WID, sort: 5 }, filters: [] }]);
  });

  it("add only a known section type", async () => {
    const calls = fakeClient();
    expect((await addSection(WID, "payment")).ok).toBe(false);
    expect(writes(calls)).toEqual([]);
  });

  it("move writes only sort", async () => {
    const calls = fakeClient({ rows: [{ id: EID, wedding_id: WID, sort: 0 }] });
    await moveEvent(EID, 1);
    for (const w of writes(calls)) expect(Object.keys(w.payload as object)).toEqual(["sort"]);
  });
});

describe("design and publish Server Actions", () => {
  it("change the template only through set_wedding_template, never an update", async () => {
    const calls = fakeClient();
    expect(await setWeddingTemplate(WID, "sindoor")).toEqual({ ok: true });
    expect(calls).toEqual([{ table: "set_wedding_template", op: "rpc", payload: { p_wedding: WID, p_template: "sindoor" }, filters: [] }]);
  });

  it("change the status only through set_wedding_status, never an update", async () => {
    const calls = fakeClient();
    expect(await setWeddingStatus(WID, "published")).toEqual({ ok: true });
    expect(await setWeddingStatus(WID, "draft")).toEqual({ ok: true });
    expect(calls.map((c) => [c.table, c.op, c.payload])).toEqual([
      ["set_wedding_status", "rpc", { p_wedding: WID, p_status: "published" }],
      ["set_wedding_status", "rpc", { p_wedding: WID, p_status: "draft" }],
    ]);
  });

  it("refuse a template the app can't render, a bad status or a bad id before asking the database", async () => {
    const calls = fakeClient();
    for (const t of ["lokta", "janti", "royal", "", "__proto__"]) {
      expect(await setWeddingTemplate(WID, t)).toEqual({ ok: false, error: "Pick a design from the list." });
    }
    expect((await setWeddingStatus(WID, "archived")).ok).toBe(false);
    expect((await setWeddingStatus("1 or 1=1", "published")).ok).toBe(false);
    expect((await setWeddingTemplate("1 or 1=1", "sindoor")).ok).toBe(false);
    expect(calls).toEqual([]);
  });

  it("check the user with getUser first", async () => {
    const calls = fakeClient({ user: null });
    expect(await setWeddingTemplate(WID, "sindoor")).toEqual({ ok: false, error: "You've been signed out. Sign in again, then try once more." });
    expect(await setWeddingStatus(WID, "published")).toEqual({ ok: false, error: "You've been signed out. Sign in again, then try once more." });
    expect(calls).toEqual([]);
  });

  it("put the database's refusals in plain words", async () => {
    fakeClient({ rpcError: { code: "P0001", message: "premium template needs payment" } });
    expect(await setWeddingTemplate(WID, "dabu")).toEqual({ ok: false, error: "Premium: available after payment" });
    fakeClient({ rpcError: { code: "42501" } });
    expect(await setWeddingTemplate(WID, "sindoor")).toEqual({ ok: false, error: "This isn't your wedding any more. Reload the page." });
    expect(await setWeddingStatus(WID, "draft")).toEqual({ ok: false, error: "This isn't your wedding any more. Reload the page." });
    fakeClient({ rpcError: { code: "57014" } });
    expect(await setWeddingStatus(WID, "draft")).toEqual({ ok: false, error: "Couldn't save. Check your connection, then try again." });
  });

  it("name the missing fields when the database refuses to publish", async () => {
    const calls = fakeClient({
      rpcError: { code: "P0001", message: "wedding is incomplete" },
      rows: [{ couple_first_en: "Ram", couple_second_en: " ", date_ad: null }],
    });
    expect(await setWeddingStatus(WID, "published")).toEqual({
      ok: false,
      error: "Fill these in before you publish: Second name (English), Wedding date.",
    });
    expect(writes(calls).map((c) => c.op)).toEqual(["rpc"]);
  });
});
