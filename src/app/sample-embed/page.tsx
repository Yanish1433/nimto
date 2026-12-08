import type { Metadata } from "next";
import { sampleFor } from "@/lib/sample-wedding";
import Chameli from "@/templates/chameli/Chameli";

// The landing page's hero phone shows this inside an iframe. A template lays itself out from the viewport, so it
// needs a real phone-sized window of its own; rendered inline it would pick its desktop layout. Not a page to index.
export const metadata: Metadata = { title: "Sample wedding", robots: { index: false, follow: false } };

export default function SampleEmbed() {
  return <Chameli wedding={sampleFor("chameli")} />;
}
