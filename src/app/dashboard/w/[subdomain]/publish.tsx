"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState } from "react";
import {
  liveMissingMessage,
  missingMessage,
  offlineMessage,
  PREMIUM_LOCKED,
} from "@/lib/publish";
import { weddingHost, weddingUrl } from "@/lib/site";
import { setWeddingStatus, setWeddingTemplate } from "./actions";
import { linkButton, smallButton } from "./autosave";
import { DesignPreview } from "./design-preview";
import { markPreviewStale } from "./live-preview";
import type { TemplateOption } from "./editor-types";

const primaryButton =
  "app-btn min-h-11 px-5 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c] disabled:opacity-60";

type Note =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "ok"; text: string }
  | { kind: "error"; text: string };

function NoteLine({ id, note }: { id: string; note: Note }) {
  return (
    <p id={id} aria-live="polite" className="mt-1 min-h-6 text-caption">
      {note.kind === "busy" && <span>Saving…</span>}
      {note.kind === "ok" && (
        <span className="font-semibold text-pati">{note.text}</span>
      )}
      {note.kind === "error" && (
        <span className="font-semibold text-sindoor">{note.text}</span>
      )}
    </p>
  );
}

type PublishArgs = {
  weddingId: string;
  subdomain: string;
  status: string;
  missing: string[];
  offline: boolean;
  onStatus: (status: string) => void;
};

// The publish state, kept once by the editor so the panel at the top and the button at the bottom
// always agree (one note, one pending flag, no double submit).
// `missing` is worked out by the page from what has been saved; the database checks the same again.
// `offline`: a save cleared something a live page needs, and the database took the page back to draft.
export function usePublish({
  weddingId,
  status,
  missing,
  offline,
  onStatus,
}: PublishArgs) {
  // A result note belongs to the status it was written for; once the status changes some other way
  // (a save took the page offline) it no longer applies.
  const [note, setNote] = useState<Note & { for?: string }>({ kind: "idle" });
  const [pressed, setPressed] = useState(false);
  const published = status === "published";
  const blocked = !published && missing.length > 0;
  const wentOffline = blocked && offline;
  const showMissing = blocked && !pressed && !wentOffline;
  const shown: Note = wentOffline
    ? { kind: "error", text: offlineMessage(missing) }
    : blocked && pressed
      ? { kind: "error", text: missingMessage(missing) }
      : note.for && note.for !== status
        ? { kind: "idle" }
        : note;

  async function change(next: "draft" | "published") {
    if (next === "published" && missing.length > 0) {
      setPressed(true); // the missing-fields line becomes the live note; no call to the server
      return;
    }
    setPressed(false);
    setNote({ kind: "busy" });
    const result = await setWeddingStatus(weddingId, next);
    if (result.ok) {
      onStatus(next);
      setNote({
        kind: "ok",
        for: next,
        text:
          next === "published"
            ? "Published. Your page is live."
            : "Unpublished. Guests can't open it now.",
      });
    } else {
      setNote({ kind: "error", text: result.error });
    }
  }
  return {
    published,
    showMissing,
    shown,
    busy: note.kind === "busy",
    change,
    missing,
  };
}
export type PublishState = ReturnType<typeof usePublish>;

function PublishButton({
  p,
  describedBy,
}: {
  p: PublishState;
  describedBy: string;
}) {
  return p.published ? (
    <button
      type="button"
      onClick={() => p.change("draft")}
      disabled={p.busy}
      className={smallButton}
      aria-describedby={describedBy}
    >
      Unpublish
    </button>
  ) : (
    <button
      type="button"
      onClick={() => p.change("published")}
      disabled={p.busy}
      className={primaryButton}
      aria-describedby={describedBy}
    >
      {p.busy ? "Publishing…" : "Publish"}
    </button>
  );
}

// The same action again at the foot of the form, so nobody scrolls back up to publish.
export function PublishBottom({ p }: { p: PublishState }) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <PublishButton p={p} describedBy={`${id}-note`} />
      <div className="min-w-0 flex-1">
        {p.showMissing && (
          <p className="text-caption font-semibold text-sindoor">
            {missingMessage(p.missing)}
          </p>
        )}
        <NoteLine id={`${id}-note`} note={p.shown} />
      </div>
    </div>
  );
}

// Publish or unpublish, the preview link, and the live link once published.
export function PublishPanel({
  subdomain,
  p,
}: {
  subdomain: string;
  p: PublishState;
}) {
  const id = useId();
  const { published, showMissing, shown, missing } = p;
  const [copied, setCopied] = useState<Note>({ kind: "idle" });

  async function copy() {
    try {
      await navigator.clipboard.writeText(weddingUrl(subdomain));
      setCopied({ kind: "ok", text: "Link copied" });
    } catch {
      setCopied({
        kind: "error",
        text: "Couldn't copy. Select the link and copy it.",
      });
    }
  }

  return (
    <div className="space-y-3">
      <p>
        {published ? (
          <>
            <span className="rounded-full bg-pati px-3 py-0.5 text-caption font-semibold text-patra">
              Published
            </span>{" "}
            Guests can open your page.
          </>
        ) : (
          <>
            <span className="rounded-full bg-lokta px-3 py-0.5 text-caption font-semibold text-masi">
              Draft
            </span>{" "}
            Only you can see it.
          </>
        )}
      </p>

      {published && (
        <div>
          <p className="font-semibold" id={`${id}-live`}>
            Your live link
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <a
              href={weddingUrl(subdomain)}
              target="_blank"
              rel="noopener"
              aria-describedby={`${id}-live`}
              className={`${linkButton} break-all`}
            >
              {weddingHost(subdomain)}
            </a>
            <button
              type="button"
              onClick={copy}
              className={smallButton}
              aria-describedby={`${id}-copied`}
            >
              Copy
            </button>
          </div>
          <NoteLine id={`${id}-copied`} note={copied} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <PublishButton
          p={p}
          describedBy={showMissing ? `${id}-missing ${id}-note` : `${id}-note`}
        />
        <Link
          href={`/dashboard/w/${subdomain}/preview`}
          className={`${linkButton} inline-flex min-h-11 items-center`}
        >
          Preview
        </Link>
      </div>
      {/* Shown before any call to the server. After a press of Publish it is the live note instead. */}
      {showMissing && (
        <p
          id={`${id}-missing`}
          className="text-caption font-semibold text-sindoor"
        >
          {missingMessage(missing)}
        </p>
      )}
      {/* The database takes such a page offline on the same save, so this is only ever a moment. */}
      {published && missing.length > 0 && (
        <p className="text-caption font-semibold text-sindoor">
          {liveMissingMessage(missing)}
        </p>
      )}
      <NoteLine id={`${id}-note`} note={shown} />
    </div>
  );
}

// The design list. A premium design stays locked until the wedding is paid for; the database
// (set_wedding_template) refuses it too.
export function DesignPicker({
  weddingId,
  initial,
  isPaid,
  options,
  legacy = null,
}: {
  weddingId: string;
  initial: string;
  isPaid: boolean;
  options: TemplateOption[];
  // A retired design the wedding still uses; named, not offered.
  legacy?: { id: string; name: string } | null;
}) {
  const id = useId();
  const [chosen, setChosen] = useState(initial);
  const [note, setNote] = useState<Note>({ kind: "idle" });
  // The design shown in the small pop-up preview, if any.
  const [previewing, setPreviewing] = useState<string | null>(null);
  const picker = useRef<HTMLFieldSetElement>(null);
  const closePreview = useCallback(() => setPreviewing(null), []);
  const previewed = options.find((o) => o.id === previewing);

  const busy = note.kind === "busy";

  async function pick(template: string) {
    // While a save is busy the radios stay focusable (aria-disabled, not disabled), so keyboard focus
    // stays on the chosen card; a change in that moment is ignored.
    if (busy) return;
    const before = chosen;
    setChosen(template);
    setNote({ kind: "busy" });
    const result = await setWeddingTemplate(weddingId, template);
    if (result.ok) {
      setNote({ kind: "ok", text: "Saved" });
      markPreviewStale();
    } else {
      setChosen(before);
      setNote({ kind: "error", text: result.error });
    }
  }

  return (
    <fieldset ref={picker} aria-describedby={`${id}-note`}>
      <legend className="sr-only">Choose a design</legend>
      {legacy && chosen === legacy.id && (
        <p className="mb-3 text-caption">
          Current design: <strong>{legacy.name}</strong>. It is no longer
          offered; pick one below to switch.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((t) => {
          const locked = t.premium && !isPaid;
          const selected = chosen === t.id;
          return (
            <div key={t.id} className="relative">
              <label
                className={`flex h-full items-start gap-3 rounded-md border-2 p-3 pr-24 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sindoor ${
                  selected ? "border-sindoor" : "border-masi/40"
                } ${locked ? "bg-lokta/60" : "bg-patra"}`}
              >
                <input
                  type="radio"
                  name={`${id}-template`}
                  value={t.id}
                  checked={selected}
                  disabled={locked}
                  aria-disabled={busy || undefined}
                  onChange={() => pick(t.id)}
                  aria-describedby={`${id}-${t.id}-about`}
                  className="mt-1 size-5 accent-sindoor focus-visible:outline-none"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">{t.name}</span>
                  <span className="mt-1 flex gap-1" aria-hidden="true">
                    {t.swatch.map((c) => (
                      <span
                        key={c}
                        className="size-5 rounded-full border border-masi/40"
                        style={{ background: c }}
                      />
                    ))}
                  </span>
                  <span
                    id={`${id}-${t.id}-about`}
                    className="mt-1 block text-caption"
                  >
                    {locked ? (
                      <span className="font-semibold">
                        Locked. {PREMIUM_LOCKED}.
                      </span>
                    ) : t.premium ? (
                      "Premium, unlocked"
                    ) : (
                      "Free"
                    )}
                  </span>
                </span>
              </label>
              {/* Outside the label, so it previews without picking; locked designs can be previewed too. */}
              <button
                type="button"
                onClick={() => setPreviewing((p) => (p === t.id ? null : t.id))}
                aria-pressed={previewing === t.id}
                aria-label={`Preview ${t.name}`}
                className="absolute top-3 right-3 rounded-full border border-masi/40 bg-patra px-3 py-1 text-caption font-semibold aria-pressed:border-sindoor aria-pressed:text-sindoor focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
              >
                Preview
              </button>
            </div>
          );
        })}
      </div>
      <NoteLine id={`${id}-note`} note={note} />
      <DesignPreview
        design={
          previewed
            ? {
                id: previewed.id,
                name: previewed.name,
                locked: previewed.premium && !isPaid,
              }
            : null
        }
        onClose={closePreview}
        keepOpenWithin={picker}
      />
    </fieldset>
  );
}
