"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PREMIUM_LOCKED } from "@/lib/publish";
import { setWeddingTemplate } from "./actions";
import { DesignPreview } from "./design-preview";
import type { TemplateOption } from "./editor-types";
import { markPreviewStale } from "./live-preview";

// The design the couple tapped "Use this design" on, shown above the picker. It changes nothing by itself: a link
// anyone can craft must not rewrite a wedding, so only the button here saves, and a locked premium design has none.
export function DesignIntent({
  intent,
  wedding,
  options,
  onApplied,
}: {
  intent: { design: string; claimed: boolean } | null;
  wedding: { id: string; template: string; is_paid: boolean };
  options: TemplateOption[];
  onApplied: (design: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" } | { kind: "error"; text: string }>({ kind: "idle" });
  const [previewing, setPreviewing] = useState(false);
  const closePreview = useCallback(() => setPreviewing(false), []);
  const option = options.find((o) => o.id === intent?.design);
  // What was stored when the page opened.
  const [wasApplied] = useState(() => wedding.template === intent?.design);
  const visible = !!option && !!intent && (!wasApplied || intent.claimed);

  useEffect(() => {
    if (visible) box.current?.scrollIntoView({ block: "center" });
  }, [visible]);

  if (!visible) return null;
  const locked = option.premium && !wedding.is_paid;
  const done = wasApplied || state.kind === "done";

  async function use() {
    if (!option || state.kind === "busy") return;
    setState({ kind: "busy" });
    const result = await setWeddingTemplate(wedding.id, option.id);
    if (!result.ok) {
      setState({ kind: "error", text: result.error });
      return;
    }
    setState({ kind: "done" });
    onApplied(option.id);
    markPreviewStale();
  }

  return (
    <div ref={box} className="rounded-xl border-2 border-sindoor bg-lokta/60 p-3">
      <p className="flex flex-wrap items-center gap-2">
        <span className="flex gap-1" aria-hidden="true">
          {option.swatch.map((c) => (
            <span key={c} className="size-5 rounded-full border border-masi/40" style={{ background: c }} />
          ))}
        </span>
        <span>
          {intent.claimed && "Your site is created. "}
          {done ? (
            <>
              It uses <strong>{option.name}</strong>.
            </>
          ) : (
            <>
              You picked <strong>{option.name}</strong>
              {intent.claimed ? ", which is not applied yet." : "."}
            </>
          )}
        </span>
      </p>
      {!done && locked && <p className="mt-1 text-caption font-semibold">Locked. {PREMIUM_LOCKED}.</p>}
      {!done && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {!locked && (
            <button
              type="button"
              onClick={use}
              aria-disabled={state.kind === "busy" || undefined}
              className="app-btn min-h-11 px-5 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]"
            >
              {state.kind === "busy" ? "Saving…" : `Use ${option.name}`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setPreviewing((p) => !p)}
            aria-pressed={previewing}
            className="min-h-11 rounded-full border border-masi/40 bg-patra px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
          >
            Preview it
          </button>
        </div>
      )}
      <p aria-live="polite" className="text-caption font-semibold text-sindoor">
        {state.kind === "error" ? state.text : ""}
      </p>
      <DesignPreview
        design={previewing ? { id: option.id, name: option.name, locked } : null}
        onClose={closePreview}
        keepOpenWithin={box}
      />
    </div>
  );
}
