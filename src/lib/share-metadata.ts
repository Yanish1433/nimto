import type { Metadata } from "next";
import { weddingUrl } from "./site";
import type { Wedding } from "./wedding";

// Raise when the card art or layout changes, so apps that cached an old picture fetch the new one.
const CARD_VERSION = 1;

// A wedding page's title, description and link preview. The image lives on the wedding's own host (<slug>.<root>/og).
export function shareMetadata(wedding: Wedding): Metadata {
  const { first, second } = wedding.couple;
  const title = `${first.en} & ${second.en} are getting married`;
  const description = `${first.en} and ${second.en} are getting married in ${wedding.city}. ${wedding.events.length} ceremonies: ${wedding.events.map((e) => e.name).join(", ")}.`;
  const edited = Date.parse(wedding.updatedAt ?? "");
  const image = {
    url: `/og?v=${CARD_VERSION}${Number.isNaN(edited) ? "" : `-${edited}`}`,
    width: 1200,
    height: 630,
    type: "image/png",
    alt: `${first.en} & ${second.en}'s wedding invitation`,
  };
  return {
    metadataBase: new URL(weddingUrl(wedding.slug)),
    title,
    description,
    openGraph: { type: "website", title, description, url: "/", siteName: "Nimto", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
