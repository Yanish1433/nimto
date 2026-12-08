import type { Metadata } from "next";
import { cookies } from "next/headers";
import Bento from "@/components/landing/Bento";
import Designs from "@/components/landing/Designs";
import FinalCta from "@/components/landing/FinalCta";
import HowItWorks from "@/components/landing/HowItWorks";
import PaperToPhone from "@/components/landing/PaperToPhone";
import PhoneHero from "@/components/landing/PhoneHero";
import Proof from "@/components/landing/Proof";
import { landingCopy } from "@/lib/landing-copy";
import { LANG_COOKIE, parseLang } from "@/lib/lang";
import { sampleWedding } from "@/lib/sample-wedding";
import { weddingUrl } from "@/lib/site";
import Sindoor from "@/templates/sindoor/Sindoor";

// Title and description in the visitor's language, using the phrases people search for.
export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const { title, description } = landingCopy[lang].meta;
  return {
    title,
    description,
    keywords: ["online wedding card Nepal", "digital nimto", "बिहे निम्तो", "wedding website Nepal", "BS AD wedding date"],
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/" },
    twitter: { title, description },
  };
}

export default async function Home() {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const t = landingCopy[lang];
  const sampleUrl = weddingUrl(sampleWedding.slug);
  return (
    <>
      <PhoneHero sample={<Sindoor wedding={sampleWedding} />} sampleUrl={sampleUrl} />
      <PaperToPhone />
      <Bento t={t.bento} />
      <HowItWorks />
      <Designs sampleUrl={sampleUrl} />
      <Proof t={t.proof} sampleUrl={sampleUrl} />
      <FinalCta t={t.cta} />
    </>
  );
}
