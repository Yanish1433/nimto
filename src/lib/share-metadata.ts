import type { Metadata } from "next";
import { ogCardFor } from "../templates/og";
import { weddingUrl } from "./site";
import type { Wedding } from "./wedding";

// Raise when the card art or layout changes, so apps that cached an old picture fetch the new one.
const CARD_VERSION = 1;

// OG_DYNAMIC=1 draws a card per couple (src/app/w/[slug]/og). That needs a paid Workers plan, so it is off and the
// preview is the template's ready-made picture (scripts/og-static.mjs), with no names on it.
// To switch it on, give the Worker the variable at run time: "vars": { "OG_DYNAMIC": "1" } in wrangler.jsonc, or
// --var OG_DYNAMIC:1 on the deploy step of scripts/deploy.mjs. Setting it only in the build's environment does nothing.
// It is read on every request, so keep it inside the function (and never NEXT_PUBLIC_, which is fixed at build time).
export function ogDynamic(): boolean {
  return process.env.OG_DYNAMIC === "1";
}

// null: no published wedding at this address.
function imagePath(wedding: Wedding | null): string {
  if (ogDynamic()) {
    const edited = Date.parse(wedding?.updatedAt ?? "");
    return `/og?v=${CARD_VERSION}${Number.isNaN(edited) ? "" : `-${edited}`}`;
  }
  const card = wedding && ogCardFor(wedding.template) ? wedding.template : "generic";
  return `/og-cards/static/${card}.png?v=${CARD_VERSION}`;
}

function preview(slug: string, wedding: Wedding | null, title: string, description: string): Metadata {
  const image = {
    url: imagePath(wedding),
    width: 1200,
    height: 630,
    type: "image/png",
    alt: wedding ? `${wedding.couple.first.en} & ${wedding.couple.second.en}'s wedding invitation` : "Nimto wedding invitation",
  };
  return {
    // The image is served by the wedding's own host.
    metadataBase: new URL(weddingUrl(slug)),
    openGraph: { type: "website", title, description, url: "/", siteName: "Nimto", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

// A wedding page's title, description and link preview.
export function shareMetadata(wedding: Wedding): Metadata {
  const { first, second } = wedding.couple;
  const title = `${first.en} & ${second.en} are getting married`;
  const description = `${first.en} and ${second.en} are getting married in ${wedding.city}. ${wedding.events.length} ceremonies: ${wedding.events.map((e) => e.name).join(", ")}.`;
  return { title, description, ...preview(wedding.slug, wedding, title, description) };
}

// A missing or unpublished wedding: the plain Nimto picture, and nothing about anyone.
export function missingShareMetadata(slug: string): Metadata {
  return preview(slug, null, "Nimto", "Wedding invitation websites for Nepal");
}
