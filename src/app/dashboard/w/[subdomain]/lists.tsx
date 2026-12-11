"use client";

import { useId, useState } from "react";
import { EVENT_QUICK_PICKS, SECTION_TYPES, type SectionType } from "@/lib/editor-fields";
import { utcToNepalLocal } from "@/lib/nepal-time";
import { bySortThenId } from "@/lib/wedding-row";
import {
  addEvent,
  addSection,
  deleteEvent,
  deleteSection,
  moveEvent,
  moveSection,
  saveEventField,
  saveSectionField,
} from "./actions";
import { markPreviewStale } from "./live-preview";
import { AutoField, inputClass, smallButton } from "./autosave";
import type { EditorEvent, EditorSection, SaveResult } from "./editor-types";

const SECTION_LABELS: Record<SectionType, string> = {
  story: "Our story",
  travel: "Travel",
  hotel: "Where to stay",
  faq: "Questions",
  gifts: "Gifts",
  info: "Good to know",
};

type Row = { id: string; sort: number };

// The list part both editors share: local rows, plus add, delete and up/down that wait for the server.
function useRows<T extends Row>(initial: T[]) {
  const [rows, setRows] = useState(() => [...initial].sort(bySortThenId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // true once the server has done it. On failure the page keeps what was typed and says why.
  async function run(action: () => Promise<SaveResult>, apply: () => void): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      if (result.ok) {
        apply();
        markPreviewStale();
      }
      else setError(result.error === "Couldn't save, retrying" ? "Couldn't save. Try again." : result.error);
      return result.ok;
    } catch {
      setError("Couldn't save. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    rows,
    busy,
    error,
    add: (action: () => Promise<{ ok: true; row: T } | { ok: false; error: string; retry: boolean }>) => {
      let added: T | undefined;
      return run(
        async () => {
          const result = await action();
          if (result.ok) added = result.row;
          return result.ok ? { ok: true } : result;
        },
        () => added && setRows((r) => [...r, added!]),
      );
    },
    remove: (id: string, action: () => Promise<SaveResult>) => run(action, () => setRows((r) => r.filter((x) => x.id !== id))),
    move: (index: number, direction: -1 | 1, action: () => Promise<SaveResult>) =>
      run(action, () =>
        setRows((r) => {
          const next = [...r];
          [next[index], next[index + direction]] = [next[index + direction], next[index]];
          return next;
        }),
      ),
  };
}

function ListError({ text }: { text: string }) {
  return (
    <p aria-live="polite" className="min-h-6 text-caption font-semibold text-sindoor">
      {text}
    </p>
  );
}

// Up, Down, and a two-step Delete (no browser dialog).
function RowTools({ label, index, count, busy, onMove, onDelete }: {
  label: string;
  index: number;
  count: number;
  busy: boolean;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={smallButton} disabled={busy || index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}>
        ↑ Up
      </button>
      <button type="button" className={smallButton} disabled={busy || index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`}>
        ↓ Down
      </button>
      {confirming ? (
        <>
          <button type="button" className={`${smallButton} border-sindoor bg-sindoor text-patra`} disabled={busy} onClick={onDelete}>
            Yes, delete {label}
          </button>
          <button type="button" className={smallButton} onClick={() => setConfirming(false)}>
            Keep it
          </button>
        </>
      ) : (
        <button type="button" className={`${smallButton} text-sindoor`} disabled={busy} onClick={() => setConfirming(true)} aria-label={`Delete ${label}`}>
          Delete
        </button>
      )}
    </div>
  );
}

export function EventsEditor({ weddingId, initial }: { weddingId: string; initial: EditorEvent[] }) {
  const list = useRows(initial);
  const id = useId();
  const [custom, setCustom] = useState("");
  const add = (name: string) => list.add(() => addEvent(weddingId, name));

  return (
    <div className="space-y-4">
      {list.rows.length === 0 && <p>No events yet. Add the first one below.</p>}
      <ol className="space-y-4">
        {list.rows.map((e, index) => {
          const save = (column: string) => (value: string) => saveEventField(e.id, column, value);
          return (
            <li key={e.id} className="space-y-3 rounded-md border border-masi/30 bg-lokta/60 p-3">
              <p className="text-caption font-semibold">Event {index + 1}</p>
              <AutoField label="Event name" initial={e.name} save={save("name")} autoComplete="off" />
              <AutoField label="Date and time (Nepal time)" type="datetime-local" initial={utcToNepalLocal(e.starts_at)} save={save("starts_at")} />
              <AutoField label="Venue" initial={e.venue ?? ""} save={save("venue")} />
              <AutoField label="Map link" hint="Starts with https://" type="url" inputMode="url" initial={e.map_url ?? ""} save={save("map_url")} />
              <AutoField label="Dress code" initial={e.dress_code ?? ""} save={save("dress_code")} />
              <RowTools
                label={e.name || `event ${index + 1}`}
                index={index}
                count={list.rows.length}
                busy={list.busy}
                onMove={(d) => list.move(index, d, () => moveEvent(e.id, d))}
                onDelete={() => list.remove(e.id, () => deleteEvent(e.id))}
              />
            </li>
          );
        })}
      </ol>

      <div className="space-y-3 border-t border-masi/20 pt-4">
        <p className="font-semibold">Add an event</p>
        <div className="flex flex-wrap gap-2">
          {EVENT_QUICK_PICKS.map((name) => (
            <button key={name} type="button" className={smallButton} disabled={list.busy} onClick={() => add(name)}>
              + {name}
            </button>
          ))}
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (custom.trim()) void add(custom).then((ok) => ok && setCustom(""));
          }}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}-custom`} className="block text-caption font-semibold">
              Or type another name
            </label>
            <input id={`${id}-custom`} value={custom} onChange={(e) => setCustom(e.target.value)} className={inputClass} autoComplete="off" />
          </div>
          <button type="submit" className={`${smallButton} py-3`} disabled={list.busy || !custom.trim()}>
            Add
          </button>
        </form>
        <ListError text={list.error} />
      </div>
    </div>
  );
}

export function SectionsEditor({ weddingId, initial }: { weddingId: string; initial: EditorSection[] }) {
  const list = useRows(initial);
  const id = useId();
  const [type, setType] = useState<SectionType>("story");

  return (
    <div className="space-y-4">
      {list.rows.length === 0 && <p>No sections yet. Tell guests your story, or where to stay.</p>}
      <ol className="space-y-4">
        {list.rows.map((s, index) => {
          const save = (column: string) => (value: string) => saveSectionField(s.id, column, value);
          const kind = SECTION_LABELS[s.type as SectionType] ?? s.type;
          return (
            <li key={s.id} className="space-y-3 rounded-md border border-masi/30 bg-lokta/60 p-3">
              <p className="text-caption font-semibold">{kind}</p>
              <AutoField label="Title" initial={s.title ?? ""} save={save("title")} autoComplete="off" />
              <AutoField label="Text (English)" multiline initial={s.body_en ?? ""} save={save("body_en")} />
              <AutoField label="पाठ (नेपाली)" lang="ne" multiline initial={s.body_ne ?? ""} save={save("body_ne")} />
              <RowTools
                label={s.title || kind}
                index={index}
                count={list.rows.length}
                busy={list.busy}
                onMove={(d) => list.move(index, d, () => moveSection(s.id, d))}
                onDelete={() => list.remove(s.id, () => deleteSection(s.id))}
              />
            </li>
          );
        })}
      </ol>

      <form
        className="flex items-end gap-2 border-t border-masi/20 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          void list.add(() => addSection(weddingId, type));
        }}
      >
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-type`} className="block font-semibold">
            Add a section
          </label>
          <select id={`${id}-type`} value={type} onChange={(e) => setType(e.target.value as SectionType)} className={inputClass}>
            {SECTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {SECTION_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={`${smallButton} py-3`} disabled={list.busy}>
          Add
        </button>
      </form>
      <ListError text={list.error} />
    </div>
  );
}
