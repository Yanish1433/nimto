import type { Metadata } from "next";
import { sampleFor } from "@/lib/sample-wedding";
import Mangal from "@/templates/mangal/Mangal";

// The landing page's hero phone shows this inside an iframe. A template lays itself out from the viewport, so it
// needs a real phone-sized window of its own; rendered inline it would pick its desktop layout. Not a page to index.
// It shows the premium Mangal design, without its opening doors (the hero's tour scrolls it on its own).
export const metadata: Metadata = { title: "Sample wedding", robots: { index: false, follow: false } };

export default function SampleEmbed() {
  return <Mangal wedding={sampleFor("mangal")} preview />;
}
