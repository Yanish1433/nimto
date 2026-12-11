"use client";

import { useId, useRef, useState } from "react";
import { compressPhoto } from "@/lib/compress-photo";
import { framingFromRow, framingStyle } from "@/lib/framing";
import { canAddGallery, galleryCap, PAID_GALLERY_CAP, photoUrl, type EditorPhoto, type PhotoKind } from "@/lib/photos";
import { smallButton } from "./autosave";
import { markPreviewStale } from "./live-preview";
import { PhotoAdjust } from "./photo-adjust";
import { coverSlot, gallerySlot } from "@/templates/photo-slots";

// Upload with progress: the file is compressed in the browser ("Shrinking"), then sent with XMLHttpRequest
// because fetch cannot report upload progress ("Uploading 40%"), then listed ("Done").
type Job = { id: number; name: string; stage: "Shrinking" | "Uploading" | "Failed"; pct: number; error?: string };

function send(weddingId: string, kind: PhotoKind, blob: Blob, width: number, height: number, onPct: (p: number) => void) {
  return new Promise<EditorPhoto>((resolve, reject) => {
    const form = new FormData();
    form.set("wedding", weddingId);
    form.set("kind", kind);
    form.set("width", String(width));
    form.set("height", String(height));
    form.set("file", blob, "photo");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/photos");
    xhr.upload.onprogress = (e) => e.lengthComputable && onPct(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error("Couldn't reach the server. Check your connection and try again."));
    xhr.onload = () => {
      let body: { ok?: boolean; photo?: EditorPhoto; error?: string } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status === 200 && body.photo) resolve(body.photo);
      else reject(new Error(body.error ?? "Couldn't upload that photo. Try again."));
    };
    xhr.send(form);
  });
}

async function call(url: string, init: RequestInit): Promise<{ ok: boolean; error?: string; photos?: EditorPhoto[] }> {
  try {
    const res = await fetch(url, init);
    return await res.json();
  } catch {
    return { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
  }
}

const byOrder = (a: EditorPhoto, b: EditorPhoto) => a.sort - b.sort || a.id.localeCompare(b.id);

export function PhotosEditor({ weddingId, initial, isPaid, template }: { weddingId: string; initial: EditorPhoto[]; isPaid: boolean; template: string }) {
  const [photos, setPhotos] = useState(initial);
  // The photo being framed, and the design whose slot shape the sheet shows.
  const [adjusting, setAdjusting] = useState<{ id: string; design: string } | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const next = useRef(1);
  const coverId = useId();
  const galleryId = useId();
  const cover = photos.find((p) => p.kind === "cover");
  const gallery = photos.filter((p) => p.kind === "gallery").sort(byOrder);
  const cap = galleryCap(isPaid);
  const framed = photos.find((p) => p.id === adjusting?.id);
  const framedAt = framed?.kind === "gallery" ? gallery.indexOf(framed) : -1;

  // The design picker saves without reloading the page, so its checked radio is newer than `template`.
  const adjust = (id: string) =>
    setAdjusting({ id, design: document.querySelector<HTMLInputElement>('[aria-labelledby="design-heading"] input:checked')?.value ?? template });

  const patch = (id: number, change: Partial<Job>) => setJobs((j) => j.map((x) => (x.id === id ? { ...x, ...change } : x)));

  async function upload(files: File[], kind: PhotoKind) {
    setMessage("");
    // Count the pictures already on their way, so a big pick cannot run past the cap.
    let count = gallery.length;
    for (const file of files) {
      const id = next.current++;
      if (kind === "gallery" && !canAddGallery(count, isPaid)) {
        setJobs((j) => [...j, { id, name: file.name, stage: "Failed", pct: 0, error: `Skipped: the gallery holds ${cap} photos.` }]);
        continue;
      }
      setJobs((j) => [...j, { id, name: file.name, stage: "Shrinking", pct: 0 }]);
      try {
        const { blob, width, height } = await compressPhoto(file);
        patch(id, { stage: "Uploading" });
        const photo = await send(weddingId, kind, blob, width, height, (pct) => patch(id, { pct }));
        if (kind === "gallery") count++;
        setPhotos((p) => [...p.filter((x) => (kind === "cover" ? x.kind !== "cover" : true)), photo]);
        setJobs((j) => j.filter((x) => x.id !== id)); // done: it shows in the grid
        markPreviewStale();
        if (files.length === 1) adjust(photo.id); // one new photo: offer to frame it straight away
      } catch (err) {
        patch(id, { stage: "Failed", error: err instanceof Error ? err.message : "Couldn't upload that photo." });
      }
    }
  }

  async function remove(photo: EditorPhoto) {
    setBusy(true);
    setMessage("");
    const result = await call(`/api/photos/${photo.id}`, { method: "DELETE" });
    if (result.ok) {
      setPhotos((p) => p.filter((x) => x.id !== photo.id));
      markPreviewStale();
    }
    else setMessage(result.error ?? "Couldn't delete that photo.");
    setBusy(false);
  }

  async function move(photo: EditorPhoto, direction: "up" | "down") {
    setBusy(true);
    setMessage("");
    const result = await call(`/api/photos/${photo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direction }),
    });
    if (result.ok && result.photos) {
      // The reorder answer has no framing: keep what each photo already had.
      setPhotos((p) => [...p.filter((x) => x.kind !== "gallery"), ...result.photos!.map((n) => ({ ...p.find((x) => x.id === n.id), ...n }))]);
      markPreviewStale();
    }
    else setMessage(result.error ?? "Couldn't move that photo.");
    setBusy(false);
  }

  const picker = (id: string, kind: PhotoKind, label: string, multiple: boolean) => (
    <div>
      <label htmlFor={id} className={`${smallButton} inline-block cursor-pointer`}>
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ""; // the same file can be picked again
          if (files.length) void upload(files, kind);
        }}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold">Cover photo</h3>
        {cover ? (
          <div className="mt-2 w-fit max-w-full overflow-hidden rounded-md border-2 border-masi/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(cover.r2_key)} alt="Your cover photo" width={cover.width} height={cover.height} className="block max-h-56 w-auto max-w-full object-cover" style={framingStyle(framingFromRow(cover))} />
          </div>
        ) : (
          <p className="mt-2 grid h-32 place-items-center rounded-md border-2 border-dashed border-masi/40 text-caption">Upload your photo</p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          {picker(coverId, "cover", cover ? "Replace cover photo" : "Choose cover photo", false)}
          {cover && (
            <button type="button" className={`${smallButton} min-h-11`} disabled={busy} onClick={() => adjust(cover.id)}>
              Adjust cover photo
            </button>
          )}
          {cover && (
            <button type="button" className={`${smallButton} text-sindoor`} disabled={busy} onClick={() => remove(cover)}>
              Remove cover photo
            </button>
          )}
        </div>
      </div>

      {(
      <div>
          <h3 className="font-semibold">
            Gallery <span className="text-caption font-normal">({gallery.length} / {cap})</span>
          </h3>
          {gallery.length === 0 && <p className="mt-2 text-caption">No gallery photos yet.</p>}
          {!isPaid && <p className="mt-2 text-caption">Free: one &ldquo;moment&rdquo; photo. A gallery of up to {PAID_GALLERY_CAP} comes with Premium.</p>}
          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((p, i) => (
              <li key={p.id} className="space-y-2">
                <div className="aspect-square overflow-hidden rounded-md border-2 border-masi/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(p.r2_key)} alt={`Gallery photo ${i + 1}`} loading="lazy" width={p.width} height={p.height} className="size-full object-cover" style={framingStyle(framingFromRow(p))} />
                </div>
                <div className="flex flex-wrap gap-1">
                  <button type="button" className={`${smallButton} min-h-11 w-full`} disabled={busy} onClick={() => adjust(p.id)} aria-label={`Adjust photo ${i + 1}`}>
                    Adjust
                  </button>
                  <button type="button" className={smallButton} disabled={busy || i === 0} onClick={() => move(p, "up")} aria-label={`Move photo ${i + 1} earlier`}>
                    ←
                  </button>
                  <button type="button" className={smallButton} disabled={busy || i === gallery.length - 1} onClick={() => move(p, "down")} aria-label={`Move photo ${i + 1} later`}>
                    →
                  </button>
                  <button type="button" className={`${smallButton} text-sindoor`} disabled={busy} onClick={() => remove(p)} aria-label={`Delete photo ${i + 1}`}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            {canAddGallery(gallery.length, isPaid) ? (
              picker(galleryId, "gallery", "Add photos", true)
            ) : (
              <p className="text-caption">The gallery is full ({cap} photos).</p>
            )}
          </div>
        </div>
      )}

      {jobs.length > 0 && (
        <ul aria-live="polite" className="space-y-1 text-caption">
          {jobs.map((j) => (
            <li key={j.id} className={j.stage === "Failed" ? "text-sindoor" : undefined}>
              {j.name}: {j.stage === "Failed" ? j.error : j.stage === "Uploading" ? `Uploading ${j.pct}%` : "Shrinking…"}
              {j.stage === "Failed" && (
                <button type="button" className="ml-2 underline underline-offset-4" onClick={() => setJobs((x) => x.filter((y) => y.id !== j.id))}>
                  Dismiss
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {framed && adjusting && (
        <PhotoAdjust
          key={framed.id}
          photo={framed}
          title={framedAt < 0 ? "Adjust cover photo" : `Adjust photo ${framedAt + 1}`}
          slot={framedAt < 0 ? coverSlot(adjusting.design, framed) : gallerySlot(adjusting.design, framedAt, gallery.length)}
          onSaved={(framing) => {
            setPhotos((p) => p.map((x) => (x.id === framed.id ? { ...x, ...framing } : x)));
            markPreviewStale();
          }}
          onClose={() => setAdjusting(null)}
        />
      )}
      {message && (
        <p role="alert" className="text-caption font-semibold text-sindoor">
          {message}
        </p>
      )}
    </div>
  );
}
