// "Use this design": a design id travels from the marketing site through sign-in to the dashboard and editor.
// Only the id travels. Every path is built here from a constant plus an id that passed parseDesign.
import { PICKER_IDS } from "../templates/picker-ids";
import { safeNext } from "./safe-next";
import { showcases } from "./template-showcase";
import type { TemplateId } from "./wedding";

export type PickedDesign = { id: TemplateId; name: string; premium: boolean };

// A query or form value anyone can craft: an offered design's id, or nothing. A repeated param (an array) is nothing.
export function parseDesign(value: unknown): TemplateId | null {
  return typeof value === "string" && (PICKER_IDS as readonly string[]).includes(value) ? (value as TemplateId) : null;
}

export function pickedDesign(value: unknown): PickedDesign | null {
  const id = parseDesign(value);
  const show = id && showcases.find((s) => s.templateId === id);
  return id && show ? { id, name: show.name, premium: show.premium } : null;
}

export function dashboardPath(design?: unknown): string {
  const id = parseDesign(design);
  return id ? `/dashboard?design=${id}` : "/dashboard";
}

// claimed: the wedding was just made for this design, so the editor says so.
export function editorPath(subdomain: string, design?: unknown, claimed = false): string {
  const id = parseDesign(design);
  const path = `/dashboard/w/${encodeURIComponent(subdomain)}`;
  return id ? `${path}?design=${id}${claimed ? "&claimed=1" : ""}` : path;
}

// The sign-in page that comes back to `next`. Encoded, so next's own "&" stays part of next.
export function loginPath(next: string): string {
  return `/login?next=${encodeURIComponent(safeNext(next))}`;
}
