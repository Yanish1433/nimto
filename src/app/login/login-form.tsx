"use client";

import { useActionState, useState } from "react";
import { MIN_PASSWORD } from "@/lib/auth-messages";
import { signIn, signUp, type AuthState } from "./actions";

const initial: AuthState = { status: "idle", email: "", mode: "signin" };
const field =
  "mt-1 block w-full rounded-md border-2 border-masi/60 bg-patra px-3 py-3 text-body focus-visible:border-masi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action, pending] = useActionState(
    (prev: AuthState, form: FormData) => (form.get("mode") === "signup" ? signUp(prev, form) : signIn(prev, form)),
    initial,
  );
  const [picked, setPicked] = useState<{ from: AuthState; mode: AuthState["mode"] } | null>(null);
  // The server's answer sets the mode; a click on the toggle overrides it until the next answer.
  const mode = picked && picked.from === state ? picked.mode : state.mode;
  const [show, setShow] = useState(false);
  const signup = mode === "signup";

  const error =
    state.status === "error"
      ? state.message
      : linkError && state.status === "idle"
        ? "That link has expired or was already used. Sign in with your password."
        : null;

  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="mode" value={mode} />
      <div role="group" aria-label="Sign in or create account" className="flex gap-2">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setPicked({ from: state, mode: m })}
            className={`flex-1 rounded-md border-2 border-masi/60 px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor ${mode === m ? "bg-masi text-patra" : "bg-patra"}`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      {state.status === "notice" && (
        <p role="status" className="rounded-md border border-pati bg-patra p-4">
          {state.message}
        </p>
      )}
      <div>
        <label htmlFor="email" className="block font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.email}
          aria-describedby={error ? "login-error" : undefined}
          aria-invalid={error ? true : undefined}
          className={field}
        />
      </div>
      <div>
        <label htmlFor="password" className="block font-semibold">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={MIN_PASSWORD}
            required
            aria-describedby={error ? "login-error" : undefined}
            className={`${field} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 px-3 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {signup && <p className="mt-1 text-sm">At least {MIN_PASSWORD} characters.</p>}
      </div>
      {error && (
        <p id="login-error" role="alert" className="font-semibold text-sindoor">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-sindoor px-6 py-3 font-semibold text-patra hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-masi disabled:opacity-70"
      >
        {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
