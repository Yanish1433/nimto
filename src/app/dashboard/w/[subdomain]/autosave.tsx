"use client";

import { useEffect, useId, useRef, useState, type InputHTMLAttributes } from "react";
import type { SaveResult } from "./editor-types";

const DEBOUNCE_MS = 800;
const RETRY_MS = 5000;

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "retrying"; error: string }
  | { kind: "invalid"; error: string };

// Saves a value about 800 ms after the couple stops typing, and at once on blur.
// The typed text lives only in this state: a failed save never replaces it, it is retried until
// it goes through (every 5 s, or now with the Retry button). An invalid value waits for an edit.
export function useAutosave(initial: string, save: (value: string) => Promise<SaveResult>) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<SaveState>({ kind: "idle" });
  const latest = useRef(initial);
  const saved = useRef(initial);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  async function flush() {
    clearTimeout(timer.current);
    const v = latest.current;
    if (busy.current || v === saved.current) return;
    busy.current = true;
    setState({ kind: "saving" });
    let result: SaveResult;
    try {
      result = await saveRef.current(v);
    } catch {
      // Offline, or the server didn't answer: the text is still here, so try again.
      result = { ok: false, error: "Couldn't save, retrying", retry: true };
    }
    busy.current = false;
    if (result.ok) {
      saved.current = v;
      if (latest.current !== v) void flush();
      else setState({ kind: "saved" });
    } else if (result.retry) {
      setState({ kind: "retrying", error: result.error });
      timer.current = setTimeout(flush, RETRY_MS);
    } else {
      setState({ kind: "invalid", error: result.error });
    }
  }

  // Warn before leaving the page while something is unsaved.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (latest.current !== saved.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(timer.current);
    };
  }, []);

  return {
    value,
    state,
    change(next: string, now = false) {
      setValue(next);
      latest.current = next;
      clearTimeout(timer.current);
      if (now) void flush();
      else timer.current = setTimeout(flush, DEBOUNCE_MS);
    },
    flush: () => void flush(),
  };
}

export function SaveStatus({ id, state, onRetry }: { id: string; state: SaveState; onRetry: () => void }) {
  return (
    <p id={id} aria-live="polite" className="mt-1 min-h-6 text-caption">
      {state.kind === "saving" && <span>Saving…</span>}
      {state.kind === "saved" && <span className="font-semibold text-pati">Saved</span>}
      {state.kind === "invalid" && <span className="font-semibold text-sindoor">{state.error}</span>}
      {state.kind === "retrying" && (
        <span className="font-semibold text-sindoor">
          {state.error === "Couldn't save, retrying" ? state.error : `${state.error} Couldn't save, retrying.`}{" "}
          <button type="button" onClick={onRetry} className={`${linkButton} text-sindoor`}>
            Retry now
          </button>
        </span>
      )}
    </p>
  );
}

export const inputClass =
  "mt-1 block w-full rounded-md border-2 border-masi/60 bg-patra px-3 py-2.5 text-body text-masi " +
  "focus-visible:border-masi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor " +
  "aria-invalid:border-sindoor";

export const linkButton =
  "font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor";

export const smallButton =
  "rounded-md border-2 border-masi px-3 py-2 text-caption font-semibold hover:underline underline-offset-4 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor disabled:opacity-60 disabled:hover:no-underline";

type FieldProps = {
  label: string;
  initial: string;
  save: (value: string) => Promise<SaveResult>;
  hint?: string;
  multiline?: boolean;
} & Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "lang" | "inputMode" | "autoComplete" | "placeholder">;

// A labelled input (or textarea) that saves itself, with its status and errors right under it.
// No maxLength: it would cut pasted text silently. Too long is an error next to the field instead.
export function AutoField({ label, initial, save, hint, multiline, ...input }: FieldProps) {
  const id = useId();
  const field = useAutosave(initial, save);
  const describedBy = `${id}-status${hint ? ` ${id}-hint` : ""}`;
  const shared = {
    id,
    value: field.value,
    onBlur: field.flush,
    "aria-describedby": describedBy,
    "aria-invalid": field.state.kind === "invalid" ? true : undefined,
    className: inputClass,
  };
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-caption">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea {...shared} lang={input.lang} rows={6} onChange={(e) => field.change(e.target.value)} />
      ) : (
        <input {...shared} {...input} onChange={(e) => field.change(e.target.value)} />
      )}
      <SaveStatus id={`${id}-status`} state={field.state} onRetry={field.flush} />
    </div>
  );
}
