"use client";

import { useId, useState } from "react";
import { CONTACTS_MAX } from "@/lib/editor-fields";
import { saveWeddingContacts, saveWeddingField } from "./actions";
import { AutoField, inputClass, SaveStatus, smallButton, useAutosave } from "./autosave";

type Contact = { name: string; phone: string };

// The extra card text the Mangal design shows: both sets of parents, the families' line and the contacts.
// Other designs ignore these fields, so they are safe to fill in before switching design.
export function MangalFields({
  weddingId,
  initial,
}: {
  weddingId: string;
  initial: {
    groom_parents_en: string | null;
    groom_parents_ne: string | null;
    bride_parents_en: string | null;
    bride_parents_ne: string | null;
    families_en: string | null;
    families_ne: string | null;
    contacts: Contact[] | null;
  };
}) {
  const field = (column: string) => (value: string) => saveWeddingField(weddingId, column, value);
  return (
    <div className="space-y-4">
      <p className="text-caption">Shown on the Mangal, Lokta, Mithila and Paubha designs. The other designs leave these out.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <AutoField
          label="Groom's parents (English)"
          hint="Write it as it should read after “Son of”, like Mr. Ram & Mrs. Sita Sharma"
          initial={initial.groom_parents_en ?? ""}
          save={field("groom_parents_en")}
          autoComplete="off"
        />
        <AutoField
          label="दुलाहाका अभिभावक (नेपाली)"
          lang="ne"
          initial={initial.groom_parents_ne ?? ""}
          save={field("groom_parents_ne")}
          autoComplete="off"
        />
        <AutoField
          label="Bride's parents (English)"
          hint="Read after “Daughter of”"
          initial={initial.bride_parents_en ?? ""}
          save={field("bride_parents_en")}
          autoComplete="off"
        />
        <AutoField
          label="दुलहीका अभिभावक (नेपाली)"
          lang="ne"
          initial={initial.bride_parents_ne ?? ""}
          save={field("bride_parents_ne")}
          autoComplete="off"
        />
        <AutoField
          label="Families (English)"
          hint="The line under “With Warm Regards”, like Sharma & Thapa Families"
          initial={initial.families_en ?? ""}
          save={field("families_en")}
          autoComplete="off"
        />
        <AutoField
          label="परिवार (नेपाली)"
          lang="ne"
          initial={initial.families_ne ?? ""}
          save={field("families_ne")}
          autoComplete="off"
        />
      </div>
      <ContactsEditor weddingId={weddingId} initial={initial.contacts ?? []} />
    </div>
  );
}

// Up to six people guests can call or message. The whole list saves as one value.
function ContactsEditor({ weddingId, initial }: { weddingId: string; initial: Contact[] }) {
  const id = useId();
  const [rows, setRows] = useState<Contact[]>(initial);
  const saver = useAutosave(JSON.stringify(initial), (value) => saveWeddingContacts(weddingId, JSON.parse(value)));

  function update(next: Contact[], now = false) {
    setRows(next);
    saver.change(JSON.stringify(next), now);
  }
  const set = (i: number, part: keyof Contact, value: string) =>
    update(rows.map((r, j) => (j === i ? { ...r, [part]: value } : r)));

  return (
    <fieldset aria-describedby={`${id}-hint ${id}-status`}>
      <legend className="font-semibold">Contacts</legend>
      <p id={`${id}-hint`} className="text-caption">
        These numbers appear on your public page: anyone with the link can see them, call them and message them on WhatsApp.
        Write each with its country code, like +977 98XXXXXXXX.
      </p>
      <ul className="mt-2 space-y-3">
        {rows.map((r, i) => (
          <li key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div>
              <label htmlFor={`${id}-n${i}`} className="block text-caption font-semibold">
                Name
              </label>
              <input
                id={`${id}-n${i}`}
                className={inputClass}
                value={r.name}
                autoComplete="off"
                onChange={(e) => set(i, "name", e.target.value)}
                onBlur={saver.flush}
              />
            </div>
            <div>
              <label htmlFor={`${id}-p${i}`} className="block text-caption font-semibold">
                Phone
              </label>
              <input
                id={`${id}-p${i}`}
                className={inputClass}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={r.phone}
                placeholder="+977 98XXXXXXXX"
                onChange={(e) => set(i, "phone", e.target.value)}
                onBlur={saver.flush}
              />
            </div>
            <button type="button" className={`${smallButton} min-h-11`} onClick={() => update(rows.filter((_, j) => j !== i), true)}>
              Remove<span className="sr-only"> contact {i + 1}</span>
            </button>
          </li>
        ))}
      </ul>
      {rows.length < CONTACTS_MAX && (
        <button type="button" className={`${smallButton} mt-3 min-h-11`} onClick={() => setRows([...rows, { name: "", phone: "" }])}>
          Add a contact
        </button>
      )}
      <SaveStatus id={`${id}-status`} state={saver.state} onRetry={saver.retryNow} />
    </fieldset>
  );
}
