import type { Metadata } from "next";
import type { ReactNode } from "react";
import { brandFontClasses } from "@/lib/brand-fonts";
import { appUrl } from "@/lib/site";
import SiteFooter from "@/components/marketing/SiteFooter";
import SiteHeader from "@/components/marketing/SiteHeader";
import "@/components/ui/ui.css";
import "@/components/motion/motion.css";
import "@/components/marketing/marketing.css";

// Share tags for every marketing page; each page sets its own title and description.
export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  openGraph: {
    type: "website",
    siteName: "Nimto",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Nimto: a red nimto envelope with a card" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  // Page kind for the design checks (tasteskill): an app people sign up to.
  other: { "page-type": "software", "site-kind": "software" },
};

// The marketing pages (/, /templates, /about, /contact) share this header and footer.
// Wedding pages, the dashboard and the editor live outside this group and never load it.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${brandFontClasses} nm-fonts mk-root`}>
      <SiteHeader />
      <main id="top">{children}</main>
      <SiteFooter />
    </div>
  );
}
