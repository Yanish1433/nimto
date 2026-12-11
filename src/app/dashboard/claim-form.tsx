"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { SLUG_RESERVED, SLUG_RULE } from "@/lib/auth-messages";
import type { PickedDesign } from "@/lib/design-intent";
import { isReservedSlug, isValidSlug } from "@/lib/host";
import { PREMIUM_LOCKED } from "@/lib/publish";
import { claimWedding, type ClaimState } from "./actions";

const initial: ClaimState = { status: "idle" };

export function ClaimForm({ rootDomain, design = null }: { rootDomain: string; design?: PickedDesign | null }) {
  const [state, action, pending] = useActionState(claimWedding, initial);
  const [value, setValue] = useState("");
  const slug = value.trim().toLowerCase();
  const reserved = isReservedSlug(slug);
  const valid = isValidSlug(slug) && !reserved;

  // Live feedback while typing; the server's answer once submitted.
  let hint: { text: string; tone: "ok" | "bad" | "plain" };
  if (state.status === "error") hint = { text: state.message, tone: "bad" };
  else if (state.status === "claimed" && slug === state.subdomain)
    hint = { text: `${state.subdomain}.${rootDomain} is yours.`, tone: "ok" };
  else if (!slug) hint = { text: SLUG_RULE, tone: "plain" };
  else if (reserved) hint = { text: SLUG_RESERVED, tone: "bad" };
  else if (valid)
    hint = { text: `${slug}.${rootDomain} looks good.`, tone: "ok" };
  else hint = { text: SLUG_RULE, tone: "bad" };

  return (
    <form action={action} className="mt-4 space-y-3" noValidate>
      {design && (
        <div className="rounded-xl border-2 border-sindoor bg-patra p-3">
          <input type="hidden" name="design" value={design.id} />
          <p>
            Design: <strong>{design.name}</strong>
          </p>
          {design.premium && (
            <p className="text-caption">
              {PREMIUM_LOCKED}. Until your site is unlocked it starts on the free Chameli design.
            </p>
          )}
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center text-caption font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
          >
            Start without it
          </Link>
        </div>
      )}
      <label htmlFor="subdomain" className="block font-semibold">
        Your address
      </label>
      <div className="flex items-stretch overflow-hidden rounded-xl border-2 border-masi/30 bg-patra focus-within:border-masi focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sindoor">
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
        <span className="flex items-center border-l border-masi/30 bg-lokta px-3 text-caption">
          .{rootDomain}
        </span>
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
        className="app-btn min-h-12 w-full px-6 py-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2a20c] disabled:opacity-70"
      >
        {pending ? "Claiming…" : "Claim this address"}
      </button>
    </form>
  );
}
