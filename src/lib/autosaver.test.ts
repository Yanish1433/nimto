import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autosaver, DEBOUNCE_MS, MAX_AUTO_RETRIES, retryDelay, type SaveResult, type SaveState } from "./autosaver";

const FAIL: SaveResult = { ok: false, error: "Couldn't save, retrying", retry: true };

function setup(answer: (value: string) => SaveResult | Promise<SaveResult>, options = {}) {
  const saves: string[] = [];
  const states: SaveState[] = [];
  const saver = new Autosaver("Hari", async (v) => (saves.push(v), answer(v)), (s) => states.push(s), options);
  return { saver, saves, states, last: () => states.at(-1) };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Autosaver", () => {
  it("saves once, about 800 ms after the last change", async () => {
    const { saver, saves, last } = setup(() => ({ ok: true }));
    saver.change("Har");
    saver.change("Hari P");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 1);
    expect(saves).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(saves).toEqual(["Hari P"]);
    expect(last()).toEqual({ kind: "saved" });
  });

  it("backs off 5 s, doubling, capped at 60 s, and stops after 10 automatic retries", async () => {
    expect([1, 2, 3, 4, 5, 6, 10].map(retryDelay)).toEqual([5000, 10000, 20000, 40000, 60000, 60000, 60000]);
    const { saver, saves, last } = setup(() => FAIL);
    saver.change("Hari Prasad", true);
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toHaveLength(1);
    expect(last()?.kind).toBe("retrying");
    await vi.advanceTimersByTimeAsync(4999);
    expect(saves).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(saves).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(60 * 60_000); // an hour later
    expect(saves).toHaveLength(1 + MAX_AUTO_RETRIES);
    expect(last()).toEqual({ kind: "stopped", error: "Couldn't save. Check your connection, then press Retry now." });

    // Retry now still works, and starts a fresh round of automatic retries.
    saver.retryNow();
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toHaveLength(2 + MAX_AUTO_RETRIES);
    expect(last()?.kind).toBe("retrying");
  });

  it("treats a thrown save (offline) as a failure worth retrying", async () => {
    const { saver, last } = setup(() => Promise.reject(new Error("offline")));
    saver.change("x", true);
    await vi.advanceTimersByTimeAsync(0);
    expect(last()).toEqual({ kind: "retrying", error: "Couldn't save, retrying" });
  });

  it("never retries on its own when signed out, and keeps the text", async () => {
    const { saver, saves, last } = setup(() => ({ ok: false, error: "You've been signed out.", retry: false, signedOut: true }));
    saver.change("Hari Prasad", true);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(saves).toEqual(["Hari Prasad"]);
    expect(last()).toEqual({ kind: "signedOut", error: "You've been signed out." });
    expect(saver.dirty).toBe(true);
  });

  it("saves newer text typed while a refused save was in flight, and clears the stale error", async () => {
    let release: (r: SaveResult) => void = () => {};
    const answers: Promise<SaveResult>[] = [
      new Promise((r) => (release = r)),
      Promise.resolve({ ok: true }),
    ];
    const { saver, saves, last } = setup(() => answers.shift()!);
    const long = "a".repeat(81);
    saver.change(long, true); // in flight
    saver.change("a".repeat(79)); // typed meanwhile
    release({ ok: false, error: "Use 80 characters or fewer (now 81).", retry: false });
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toEqual([long, "a".repeat(79)]);
    expect(last()).toEqual({ kind: "saved" });
  });

  it("saves newer text typed while a failing save was in flight, without waiting for the retry", async () => {
    let release: (r: SaveResult) => void = () => {};
    const answers: Promise<SaveResult>[] = [new Promise((r) => (release = r)), Promise.resolve({ ok: true })];
    const { saver, saves, last } = setup(() => answers.shift()!);
    saver.change("one", true);
    saver.change("two");
    release(FAIL);
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toEqual(["one", "two"]);
    expect(last()).toEqual({ kind: "saved" });
  });

  it("shows Saved, not an old error, when the text goes back to what is stored", async () => {
    const { saver, saves, last } = setup(() => FAIL);
    saver.change("Harry", true);
    await vi.advanceTimersByTimeAsync(0);
    expect(last()?.kind).toBe("retrying");
    saver.change("Hari", true); // what the database already holds
    await vi.advanceTimersByTimeAsync(0);
    expect(last()).toEqual({ kind: "saved" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(saves).toEqual(["Harry"]);
  });

  it("with holdEmpty, never saves an empty value on the debounce, only when asked", async () => {
    const { saver, saves } = setup(() => ({ ok: true }), { holdEmpty: true });
    saver.change(""); // a date input mid-retype
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS * 2);
    await saver.flush(); // blur
    expect(saves).toEqual([]);
    expect(saver.dirty).toBe(false);
    saver.change("", true); // the Clear button
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toEqual([""]);
  });
});
