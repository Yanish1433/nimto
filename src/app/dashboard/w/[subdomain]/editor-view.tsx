"use client";

import Link from "next/link";
import { useId, useState } from "react";
import {
  adToBs,
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  BS_MONTHS,
  bsMonthLength,
  bsToAd,
  BsDateError,
  formatBsNepali,
  type BsDate,
} from "@/lib/bs-date";
import { marketingFontVars } from "@/components/marketing/fonts";
import { missingForPublish } from "@/lib/publish";
import { saveWeddingDate, saveWeddingField } from "./actions";
import { DesignIntent } from "./design-intent";
import {
  AutoField,
  inputClass,
  linkButton,
  SaveStatus,
  useAutosave,
} from "./autosave";
import type {
  EditorWedding,
  SaveResult,
  TemplateOption,
  WeddingSaveResult,
} from "./editor-types";
import { EventsEditor, SectionsEditor } from "./lists";
import { MangalFields } from "./mangal-fields";
import { LivePreview } from "./live-preview";
import { PhotosEditor } from "./photos";
import { PremiumUnlock, type PaymentProps } from "./premium-unlock";
import "../../../app.css";
import {
  DesignPicker,
  PublishBottom,
  PublishPanel,
  usePublish,
} from "./publish";

export function EditorView({
  wedding,
  templates,
  legacy = null,
  intent = null,
  payment = { esewa: false, khalti: false, test: false, demo: false },
}: {
  wedding: EditorWedding;
  templates: TemplateOption[];
  // The design the wedding shows when the picker doesn't list it (Sindoor).
  legacy?: { id: string; name: string } | null;
  // A design picked on the marketing site, waiting for the couple to confirm.
  intent?: { design: string; claimed: boolean } | null;
  payment?: PaymentProps;
}) {
  // Set when the design is applied from the banner, so the picker below starts again on it.
  const [applied, setApplied] = useState<string | null>(null);
  const field = (column: string) => (value: string) =>
    saveWeddingField(wedding.id, column, value);
  const [status, setStatus] = useState(wedding.status);
  // True once a save cleared something a live page needs and the database took it back to draft.
  const [offline, setOffline] = useState(false);
  // What publishing needs, as last saved, so the page can say what is missing before asking the server.
  const [facts, setFacts] = useState({
    couple_first_en: wedding.couple_first_en,
    couple_second_en: wedding.couple_second_en,
    date_ad: wedding.date_ad,
  });
  // `status` is the one this render saw when the save started: published then, draft now means the
  // database's trigger took the page offline (or it was unpublished elsewhere; either way it is draft).
  const followStatus = (result: WeddingSaveResult) => {
    if (result.ok && result.status === "draft" && status === "published") {
      setStatus("draft");
      setOffline(true);
    }
  };
  const tracked =
    (column: "couple_first_en" | "couple_second_en") =>
    async (value: string) => {
      const result = await field(column)(value);
      if (result.ok) setFacts((f) => ({ ...f, [column]: value.trim() }));
      followStatus(result);
      return result;
    };
  const missing = missingForPublish(facts);
  const publish = usePublish({
    weddingId: wedding.id,
    subdomain: wedding.subdomain,
    status,
    missing,
    offline,
    onStatus: (next) => {
      setStatus(next);
      setOffline(false);
    },
  });
  const done = 3 - missing.length;
  return (
    <div
      className={`${marketingFontVars} app-root app-bg relative min-h-screen`}
    >
      <div className="mx-auto flex max-w-[1180px] items-start justify-center gap-10 px-4 sm:px-6">
      <main className="w-full min-w-0 max-w-2xl pb-24 pt-8 text-body leading-relaxed">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]"
        >
          ← Your weddings
        </Link>
        <h1 className="mt-2 font-display text-h2 leading-tight break-words text-white">
          Edit {wedding.subdomain}
        </h1>
        <p className="mt-1 text-caption text-white/85">
          {status === "published" ? "Published" : "Draft"}. Every field saves by
          itself as you type.
        </p>
        <div className="mt-4" role="group" aria-label="Before you can publish">
          <div className="flex items-center justify-between text-caption font-semibold text-white">
            <span>
              {done === 3 ? "The basics are done" : `${done} of 3 basics done`}
            </span>
            <span className="text-white/80">
              {done === 3 ? "" : `Still needed: ${missing.join(", ")}`}
            </span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-[#f2a20c] transition-[width] duration-500"
              style={{ width: `${(done / 3) * 100}%` }}
            />
          </div>
        </div>

        <Card title="Publish" id="publish" step={0}>
          <PublishPanel subdomain={wedding.subdomain} p={publish} />
        </Card>

        <Card title="Design" id="design" step={1}>
          {/* An id the picker doesn't list renders as `legacy` (Sindoor), like weddingFromRow. */}
          <DesignIntent intent={intent} wedding={wedding} options={templates} onApplied={setApplied} />
          <DesignPicker
            key={applied ?? "stored"}
            weddingId={wedding.id}
            initial={
              applied ??
              (templates.some((t) => t.id === wedding.template)
                ? wedding.template
                : (legacy?.id ?? templates[0].id))
            }
            legacy={legacy}
            isPaid={wedding.is_paid}
            options={templates}
          />
          <PremiumUnlock weddingId={wedding.id} isPaid={wedding.is_paid} payment={payment} />
        </Card>

        <Card title="The couple" id="couple" step={2}>
          <div className="grid gap-4 sm:grid-cols-2">
            <AutoField
              label="Groom's name (English)"
              initial={wedding.couple_first_en}
              save={tracked("couple_first_en")}
              autoComplete="off"
            />
            <AutoField
              label="बेहुलाको नाम (नेपाली)"
              lang="ne"
              initial={wedding.couple_first_ne}
              save={field("couple_first_ne")}
              autoComplete="off"
            />
            <AutoField
              label="Bride's name (English)"
              initial={wedding.couple_second_en}
              save={tracked("couple_second_en")}
              autoComplete="off"
            />
            <AutoField
              label="बेहुलीको नाम (नेपाली)"
              lang="ne"
              initial={wedding.couple_second_ne}
              save={field("couple_second_ne")}
              autoComplete="off"
            />
          </div>
        </Card>

        <Card title="The day" id="day" step={3}>
          <WeddingDate
            weddingId={wedding.id}
            initial={wedding.date_ad ?? ""}
            onSaved={(ad, result) => {
              setFacts((f) => ({ ...f, date_ad: ad || null }));
              followStatus(result);
            }}
          />
          <AutoField
            label="City"
            initial={wedding.city ?? ""}
            save={field("city")}
            autoComplete="address-level2"
          />
          <AutoField
            label="Venue"
            initial={wedding.venue ?? ""}
            save={field("venue")}
          />
          <AutoField
            label="Google Maps link"
            hint="In Google Maps, tap Share and copy the link. It starts with https://"
            type="url"
            inputMode="url"
            initial={wedding.map_url ?? ""}
            save={field("map_url")}
            placeholder="https://maps.app.goo.gl/…"
          />
          <AutoField
            label="Contact number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            initial={wedding.contact ?? ""}
            save={field("contact")}
          />
          <Language
            initial={wedding.language_default}
            save={field("language_default")}
          />
        </Card>

        <Card title="Families and contacts" id="families" step={4}>
          <MangalFields weddingId={wedding.id} initial={wedding} />
        </Card>

        <Card title="Photos" id="photos" step={5}>
          <PhotosEditor
            weddingId={wedding.id}
            initial={wedding.photos ?? []}
            isPaid={wedding.is_paid}
            template={wedding.template}
          />
        </Card>

        <Card title="Events" id="events" step={6}>
          <EventsEditor weddingId={wedding.id} initial={wedding.events} />
        </Card>

        <Card title="Story and info" id="sections" step={7}>
          <SectionsEditor weddingId={wedding.id} initial={wedding.sections} />
        </Card>

        <Card title="Ready to publish?" id="publish-bottom" step={8}>
          <PublishBottom p={publish} />
        </Card>
      </main>
      <LivePreview subdomain={wedding.subdomain} />
      </div>
    </div>
  );
}

function Card({
  title,
  id,
  step,
  children,
}: {
  title: string;
  id: string;
  step: number;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="app-card mt-6 space-y-4 p-4 sm:p-6"
    >
      <h2
        id={`${id}-heading`}
        className="flex items-center gap-3 border-b border-masi/10 pb-3 font-display text-h3 leading-tight"
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-sindoor font-body text-sm font-bold text-white"
        >
          {step === 8 ? "✓" : step + 1}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

const longAd = (ad: string) =>
  new Date(`${ad}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function toBs(ad: string): BsDate | null {
  try {
    return ad ? adToBs(ad) : null;
  } catch (err) {
    if (err instanceof BsDateError) return null;
    throw err;
  }
}

const YEARS = Array.from(
  { length: BS_MAX_YEAR - BS_MIN_YEAR + 1 },
  (_, i) => BS_MIN_YEAR + i,
);

// One stored fact, the AD date; the BS date is worked out from it (here for the page, on the server for storage).
// Either side can be entered and the other follows.
function WeddingDate({
  weddingId,
  initial,
  onSaved,
}: {
  weddingId: string;
  initial: string;
  onSaved: (ad: string, result: WeddingSaveResult) => void;
}) {
  const id = useId();
  const date = useAutosave(
    initial,
    async (ad) => {
      const result = await saveWeddingDate(weddingId, ad);
      if (result.ok) onSaved(ad, result);
      return result;
    },
    { holdEmpty: true },
  );
  const fromAd = toBs(date.value);
  // A half-picked BS date (say, a year with no month yet) lives here until it is complete.
  const [draft, setDraft] = useState<Partial<BsDate> | null>(null);
  const bs: Partial<BsDate> = draft ?? fromAd ?? {};

  function pickBs(part: keyof BsDate, raw: string) {
    const next = { ...bs, [part]: raw ? Number(raw) : undefined };
    if (next.year && next.month && next.day) {
      const day = Math.min(next.day, bsMonthLength(next.year, next.month));
      setDraft(null);
      date.change(bsToAd({ year: next.year, month: next.month, day }), true);
    } else {
      setDraft(next);
    }
  }

  const days = bs.year && bs.month ? bsMonthLength(bs.year, bs.month) : 32;
  const select = `${inputClass} pr-2`;
  return (
    <fieldset aria-describedby={`${id}-status ${id}-both`}>
      <legend className="font-semibold">Wedding date</legend>
      <p id={`${id}-both`} className="text-caption">
        Enter it in either calendar. The other fills in by itself.
      </p>
      <div className="mt-2">
        <label
          htmlFor={`${id}-ad`}
          className="block text-caption font-semibold"
        >
          AD (English calendar)
        </label>
        <input
          id={`${id}-ad`}
          type="date"
          value={date.value}
          onChange={(e) => {
            setDraft(null);
            date.change(e.target.value);
          }}
          onBlur={date.flush}
          aria-invalid={date.state.kind === "invalid" ? true : undefined}
          className={inputClass}
        />
        {/* While a segment is retyped the input reads "": that is never saved. Clearing is this button. */}
        {(date.value || fromAd) && (
          <button
            type="button"
            className={`${linkButton} mt-2 text-caption`}
            onClick={() => {
              setDraft(null);
              date.change("", true);
            }}
          >
            Clear the date
          </button>
        )}
      </div>
      <div className="mt-3 grid grid-cols-[5.25rem_1fr_4.25rem] gap-2">
        <div>
          <label
            htmlFor={`${id}-y`}
            className="block text-caption font-semibold"
          >
            BS year <span lang="ne">(साल)</span>
          </label>
          <select
            id={`${id}-y`}
            value={bs.year ?? ""}
            onChange={(e) => pickBs("year", e.target.value)}
            className={select}
          >
            <option value="">—</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor={`${id}-m`}
            className="block text-caption font-semibold"
          >
            Month <span lang="ne">(महिना)</span>
          </label>
          <select
            id={`${id}-m`}
            value={bs.month ?? ""}
            onChange={(e) => pickBs("month", e.target.value)}
            className={select}
          >
            <option value="">—</option>
            {BS_MONTHS.map((m, i) => (
              <option key={m.en} value={i + 1}>
                {m.ne} · {m.en}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor={`${id}-d`}
            className="block text-caption font-semibold"
          >
            Day <span lang="ne">(गते)</span>
          </label>
          <select
            id={`${id}-d`}
            value={bs.day ?? ""}
            onChange={(e) => pickBs("day", e.target.value)}
            className={select}
          >
            <option value="">—</option>
            {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>
      {fromAd && !draft && (
        <p className="mt-2 text-caption">
          <span lang="ne" className="font-semibold">
            {formatBsNepali(fromAd)}
          </span>{" "}
          · {fromAd.day} {BS_MONTHS[fromAd.month - 1].en} {fromAd.year} BS ·{" "}
          {longAd(date.value)}
        </p>
      )}
      <SaveStatus
        id={`${id}-status`}
        state={date.state}
        onRetry={date.retryNow}
      />
    </fieldset>
  );
}

function Language({
  initial,
  save,
}: {
  initial: string;
  save: (value: string) => Promise<SaveResult>;
}) {
  const id = useId();
  const lang = useAutosave(initial, save);
  return (
    <fieldset aria-describedby={`${id}-status`}>
      <legend className="font-semibold">Guest page opens in</legend>
      <div className="mt-1 flex gap-6">
        {[
          { value: "en", label: "English" },
          { value: "ne", label: "नेपाली", lang: "ne" },
        ].map((o) => (
          <label
            key={o.value}
            className="flex items-center gap-2 py-1"
            lang={o.lang}
          >
            <input
              type="radio"
              name={`${id}-language`}
              value={o.value}
              checked={lang.value === o.value}
              onChange={() => lang.change(o.value, true)}
              className="size-5 accent-sindoor focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
            />
            {o.label}
          </label>
        ))}
      </div>
      <SaveStatus
        id={`${id}-status`}
        state={lang.state}
        onRetry={lang.retryNow}
      />
    </fieldset>
  );
}
