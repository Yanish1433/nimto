"use client";

import { useActionState, useState } from "react";
import { SLUG_RULE } from "@/lib/auth-messages";
import { isValidSlug } from "@/lib/host";
import { claimWedding, type ClaimState } from "./actions";

const initial: ClaimState = { status: "idle" };

export function ClaimForm({ rootDomain }: { rootDomain: string }) {
  const [state, action, pending] = useActionState(claimWedding, initial);
  const [value, setValue] = useState("");
  const slug = value.trim().toLowerCase();
  const valid = isValidSlug(slug);

  // Live feedback while typing; the server's answer once submitted.
  let hint: { text: string; tone: "ok" | "bad" | "plain" };
  if (state.status === "error") hint = { text: state.message, tone: "bad" };
  else if (state.status === "claimed" && slug === state.subdomain) hint = { text: `${state.subdomain}.${rootDomain} is yours.`, tone: "ok" };
  else if (!slug) hint = { text: SLUG_RULE, tone: "plain" };
  else if (valid) hint = { text: `${slug}.${rootDomain} looks good.`, tone: "ok" };
  else hint = { text: SLUG_RULE, tone: "bad" };

  return (
    <form action={action} className="mt-4 space-y-3" noValidate>
      <label htmlFor="subdomain" className="block font-semibold">
        Your address
      </label>
      <div className="flex items-stretch overflow-hidden rounded-md border-2 border-masi/60 bg-patra focus-within:border-masi focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sindoor">
        <input
          id="subdomain"
          name="subdomain"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={40}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby="subdomain-hint"
          aria-invalid={hint.tone === "bad" ? true : undefined}
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-body outline-none"
          placeholder="ram-sita"
        />
        <span className="flex items-center border-l border-masi/30 bg-lokta px-3 text-caption">.{rootDomain}</span>
      </div>
      <p
        id="subdomain-hint"
        aria-live="polite"
        className={`text-caption ${hint.tone === "bad" ? "font-semibold text-sindoor" : hint.tone === "ok" ? "font-semibold text-pati" : ""}`}
      >
        {hint.text}
      </p>
      <button
        type="submit"
        disabled={pending || !valid}
        className="w-full rounded-md bg-sindoor px-6 py-3 font-semibold text-patra hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-masi disabled:opacity-70 disabled:hover:no-underline"
      >
        {pending ? "Claiming…" : "Claim this address"}
      </button>
    </form>
  );
}
