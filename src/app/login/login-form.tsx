"use client";

import { useActionState } from "react";
import { sendLink, type SendLinkState } from "./actions";

const initial: SendLinkState = { status: "idle" };

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action, pending] = useActionState(sendLink, initial);

  if (state.status === "sent") {
    return (
      <div role="status" className="mt-8 rounded-md border border-pati bg-patra p-5">
        <h2 className="font-display text-lead font-semibold">Check your email</h2>
        <p className="mt-2">
          We sent a sign-in link to <strong className="break-all">{state.email}</strong>. Open it on this device to
          continue.
        </p>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : linkError ? "That link has expired or was already used. Send a new one." : null;

  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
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
          aria-describedby={error ? "login-error" : undefined}
          aria-invalid={error ? true : undefined}
          className="mt-1 block w-full rounded-md border-2 border-masi/60 bg-patra px-3 py-3 text-body focus-visible:border-masi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
        />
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
        {pending ? "Sending…" : "Send me a sign-in link"}
      </button>
    </form>
  );
}
