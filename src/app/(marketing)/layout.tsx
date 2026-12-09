import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { marketingFontVars } from "@/components/marketing/fonts";
import { LANG_COOKIE, parseLang } from "@/lib/lang";
import { appUrl } from "@/lib/site";
import SiteFooter from "@/components/marketing/SiteFooter";
import SiteHeader from "@/components/marketing/SiteHeader";
import LangProvider from "@/components/landing/LangProvider";
import SmoothScroll from "@/components/landing/SmoothScroll";
import WhatsAppButton from "@/components/landing/WhatsAppButton";
import "@/components/ui/ui.css";
import "@/components/motion/motion.css";
import "@/components/marketing/marketing.css";
import "@/components/landing/landing.css";
import "@/components/landing/below.css";
import "@/components/landing/backdrop.css";

// Share tags for every marketing page; each page sets its own title and description. The share image is
// ./opengraph-image.tsx in this folder.
export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  openGraph: { type: "website", siteName: "Nimto" },
  twitter: { card: "summary_large_image" },
};

// The marketing pages (/, /templates, /about, /contact) share this header and footer.
// Wedding pages, the dashboard and the editor live outside this group and never load it. Only this group reads the
// language cookie, so guest pages stay static.
export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <div lang={lang} className={`${marketingFontVars} mk-root`}>
      <LangProvider initial={lang}>
        <SmoothScroll>
          <SiteHeader />
          <main id="top">{children}</main>
          <SiteFooter />
          <WhatsAppButton />
        </SmoothScroll>
      </LangProvider>
    </div>
  );
}
