"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState, type InputHTMLAttributes } from "react";
import {
  Autosaver,
  type AutosaverOptions,
  type SaveResult,
  type SaveState,
} from "@/lib/autosaver";
import { safeNext } from "@/lib/safe-next";
import { markPreviewStale } from "./live-preview";

export type { SaveState };

// React state around an Autosaver (src/lib/autosaver.ts), which holds the save rules.
export function useAutosave(
  initial: string,
  save: (value: string) => Promise<SaveResult>,
  options?: AutosaverOptions,
) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<SaveState>({ kind: "idle" });
  // One Autosaver for the field's life; it always calls the latest save function.
  const [saver] = useState(
    () =>
      new Autosaver(
        initial,
        save,
        (next) => {
          setState(next);
          if (next.kind === "saved") markPreviewStale();
        },
        options,
      ),
  );
  useEffect(() => {
    saver.replaceSave(save);
  });

  // Warn before leaving the page while something is unsaved.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saver.dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      saver.dispose();
    };
  }, [saver]);

  return {
    value,
    state,
    change(next: string, now = false) {
      setValue(next);
      saver.change(next, now);
    },
    flush: () => void saver.flush(),
    retryNow: () => saver.retryNow(),
  };
}

export function SaveStatus({
  id,
  state,
  onRetry,
}: {
  id: string;
  state: SaveState;
  onRetry: () => void;
}) {
  const pathname = usePathname();
  const retry = (
    <button
      type="button"
      onClick={onRetry}
      className={`${linkButton} text-sindoor`}
    >
      Retry now
    </button>
  );
  return (
    <p id={id} aria-live="polite" className="mt-1 min-h-6 text-caption">
      {state.kind === "saving" && <span>Saving…</span>}
      {state.kind === "saved" && (
        <span className="font-semibold text-pati">Saved</span>
      )}
      {state.kind === "invalid" && (
        <span className="font-semibold text-sindoor">{state.error}</span>
      )}
      {(state.kind === "retrying" || state.kind === "stopped") && (
        <span className="font-semibold text-sindoor">
          {state.error === "Couldn't save, retrying" || state.kind === "stopped"
            ? state.error
            : `${state.error} Couldn't save, retrying.`}{" "}
          {retry}
        </span>
      )}
      {state.kind === "signedOut" && (
        <span className="font-semibold text-sindoor">
          {state.error}{" "}
          <Link
            href={`/login?next=${encodeURIComponent(safeNext(pathname))}`}
            target="_blank"
            className={`${linkButton} text-sindoor`}
          >
            Sign in
          </Link>{" "}
          then {retry}
        </span>
      )}
    </p>
  );
}

export const inputClass =
  "mt-1 block w-full rounded-xl border-2 border-masi/30 bg-patra px-3 py-2.5 min-h-11 text-body text-masi " +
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
} & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "lang" | "inputMode" | "autoComplete" | "placeholder"
>;

// A labelled input (or textarea) that saves itself, with its status and errors right under it.
// No maxLength: it would cut pasted text silently. Too long is an error next to the field instead.
export function AutoField({
  label,
  initial,
  save,
  hint,
  multiline,
  ...input
}: FieldProps) {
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
        <textarea
          {...shared}
          lang={input.lang}
          rows={6}
          onChange={(e) => field.change(e.target.value)}
        />
      ) : (
        <input
          {...shared}
          {...input}
          onChange={(e) => field.change(e.target.value)}
        />
      )}
      <SaveStatus
        id={`${id}-status`}
        state={field.state}
        onRetry={field.retryNow}
      />
    </div>
  );
}
