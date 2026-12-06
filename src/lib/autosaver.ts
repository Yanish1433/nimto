// The editor's autosave, without React, so it can be tested with fake timers.
//
//   * Saves about 800 ms after the last change, or at once (blur, a picked option, Retry now).
//   * Never replaces the typed text: the newest text is always the next thing saved, whatever the
//     last answer was (saved, refused or failed).
//   * A failure that may pass (network, server) is retried with backoff: 5 s, doubling, at most 60 s,
//     and at most 10 times on its own. After that only Retry now tries again.
//   * Signed out, or a refused value, is never retried on its own: the couple has to act.

// retry: the save may work if tried again. signedOut: the session is gone; sign in again.
export type SaveResult = { ok: true } | { ok: false; error: string; retry: boolean; signedOut?: boolean };

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "retrying"; error: string }
  | { kind: "stopped"; error: string }
  | { kind: "signedOut"; error: string }
  | { kind: "invalid"; error: string };

export const DEBOUNCE_MS = 800;
export const MAX_AUTO_RETRIES = 10;
const NETWORK = "Couldn't save, retrying";

export function retryDelay(attempt: number): number {
  return Math.min(5000 * 2 ** (attempt - 1), 60_000);
}

export type AutosaverOptions = {
  // Empty text from a change is held back, never saved by the debounce: a date input reports ""
  // while a segment is retyped. An explicit save (now = true) still saves it.
  holdEmpty?: boolean;
};

export class Autosaver {
  private latest: string;
  private saved: string;
  private busy = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  private state: SaveState = { kind: "idle" };

  constructor(
    initial: string,
    private save: (value: string) => Promise<SaveResult>,
    private readonly onState: (state: SaveState) => void,
    private readonly options: AutosaverOptions = {},
  ) {
    this.latest = initial;
    this.saved = initial;
  }

  // The page passes a new save function on each render; the next save uses it.
  replaceSave(save: (value: string) => Promise<SaveResult>) {
    this.save = save;
  }

  get dirty() {
    return this.latest !== this.saved;
  }

  change(value: string, now = false) {
    if (value === "" && !now && this.options.holdEmpty) return;
    this.latest = value;
    clearTimeout(this.timer);
    if (now) void this.flush();
    else this.timer = setTimeout(() => void this.flush(), DEBOUNCE_MS);
  }

  // Blur and Retry now: save the newest text at once, and give automatic retries a fresh start.
  retryNow() {
    this.failures = 0;
    void this.flush();
  }

  dispose() {
    clearTimeout(this.timer);
  }

  private set(state: SaveState) {
    this.state = state;
    this.onState(state);
  }

  async flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.busy) return; // the answer in flight checks for newer text
    const v = this.latest;
    if (v === this.saved) {
      // Nothing pending: never leave an old error or "retrying" on screen.
      if (this.state.kind !== "idle" && this.state.kind !== "saved") this.set({ kind: "saved" });
      return;
    }
    this.busy = true;
    this.set({ kind: "saving" });
    let result: SaveResult;
    try {
      result = await this.save(v);
    } catch {
      result = { ok: false, error: NETWORK, retry: true };
    }
    this.busy = false;

    if (result.ok) {
      this.saved = v;
      this.failures = 0;
    }
    // Newer text arrived while this save was in flight: it goes next, whatever this answer was.
    if (this.latest !== v) return this.flush();

    if (result.ok) {
      this.set({ kind: "saved" });
    } else if (result.signedOut) {
      this.set({ kind: "signedOut", error: result.error });
    } else if (!result.retry) {
      this.set({ kind: "invalid", error: result.error });
    } else {
      this.failures += 1;
      if (this.failures > MAX_AUTO_RETRIES) {
        this.set({ kind: "stopped", error: "Couldn't save. Check your connection, then press Retry now." });
      } else {
        this.set({ kind: "retrying", error: result.error });
        this.timer = setTimeout(() => void this.flush(), retryDelay(this.failures));
      }
    }
  }
}
