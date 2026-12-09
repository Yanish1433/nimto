"use client";

import { useActionState, useState } from "react";
import { looksLikeEmail, MIN_PASSWORD } from "@/lib/auth-messages";
import { signIn, signUp, type AuthState } from "./actions";

const initial: AuthState = { status: "idle", email: "", mode: "signin" };
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]";

// A hint only: the server decides. Counts what the password has, never blocks a submit.
function strength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= MIN_PASSWORD) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return {
    score,
    label: ["Too short", "Okay", "Good", "Strong", "Very strong"][score],
  };
}
const BAR = ["#b3122e", "#f2a20c", "#f2a20c", "#0f6b3f"];

export function LoginForm({
  next,
  linkError,
}: {
  next: string;
  linkError: boolean;
}) {
  const [state, action, pending] = useActionState(
    (prev: AuthState, form: FormData) =>
      form.get("mode") === "signup" ? signUp(prev, form) : signIn(prev, form),
    initial,
  );
  const [picked, setPicked] = useState<{
    from: AuthState;
    mode: AuthState["mode"];
  } | null>(null);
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

  const [email, setEmail] = useState(state.email);
  const [emailTouched, setEmailTouched] = useState(false);
  const [pw, setPw] = useState("");
  const emailHint =
    emailTouched && email.trim() && !looksLikeEmail(email.trim())
      ? "That doesn't look like an email address yet."
      : null;
  const st = strength(pw);

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="mode" value={mode} />
      <div>
        <h1 className="font-display text-3xl leading-tight">
          {signup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1 text-[#4a3a4d]">
          {signup
            ? "Start your invitation in a few minutes."
            : "Use your email and a password."}
        </p>
      </div>
      <div
        role="group"
        aria-label="Sign in or create account"
        data-mode={mode}
        className="mode-switch"
      >
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setPicked({ from: state, mode: m })}
            className={`rounded-[10px] ${ring}`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      {state.status === "notice" && (
        <p
          role="status"
          className="rounded-xl border-l-4 border-[#0f6b3f] bg-[#eef0f2] p-4"
        >
          {state.message}
        </p>
      )}
      <div>
        <div className="fl">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            placeholder=" "
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmailTouched(true)}
            aria-describedby={
              emailHint ? "email-hint" : error ? "login-error" : undefined
            }
            aria-invalid={emailHint || error ? true : undefined}
            className="rounded-xl"
          />
          <label htmlFor="email">Email</label>
        </div>
        {emailHint && (
          <p
            id="email-hint"
            className="mt-1 text-sm font-semibold text-[#b3122e]"
          >
            {emailHint}
          </p>
        )}
      </div>
      <div>
        <div className="fl">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={MIN_PASSWORD}
            required
            placeholder=" "
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            aria-describedby={
              `${signup ? "pw-hint " : ""}${error ? "login-error" : ""}`.trim() ||
              undefined
            }
            aria-invalid={error ? true : undefined}
            className="rounded-xl pr-20"
          />
          <label htmlFor="password">Password</label>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-pressed={show}
            className={`absolute inset-y-0 right-0 min-w-[4.5rem] rounded-r-xl px-3 font-bold text-[#8f0f25] ${ring}`}
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {signup && (
          <div id="pw-hint" className="mt-2">
            <div
              className="strength grid grid-cols-4 gap-1.5"
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((i) => (
                <i
                  key={i}
                  style={
                    pw && i < st.score
                      ? { background: BAR[Math.min(st.score, 4) - 1] }
                      : undefined
                  }
                />
              ))}
            </div>
            <p className="mt-1 text-sm" aria-live="polite">
              {pw ? `${st.label}. ` : ""}Use at least {MIN_PASSWORD} characters.
            </p>
          </div>
        )}
      </div>
      {error && (
        <p
          id="login-error"
          role="alert"
          className="rounded-xl border-l-4 border-[#b3122e] bg-[#eef0f2] p-3 font-semibold text-[#8f0f25]"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={`app-btn flex min-h-12 w-full items-center justify-center gap-2 px-6 py-3 disabled:opacity-80 ${ring}`}
      >
        {pending && <span className="spin" aria-hidden="true" />}
        {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
