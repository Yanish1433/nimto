import type { ReactNode } from "react";
import { brandFontClasses } from "@/lib/brand-fonts";
import SiteHeader from "@/components/marketing/SiteHeader";
import "@/components/ui/ui.css";
import "@/components/marketing/marketing.css";

// The marketing pages (/, /templates, /about, /contact) share this header and footer.
// Wedding pages, the dashboard and the editor live outside this group and never load it.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${brandFontClasses} nm-fonts mk-root`}>
      <SiteHeader />
      <main id="top">{children}</main>
    </div>
  );
}
