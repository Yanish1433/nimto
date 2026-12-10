import type { Metadata } from "next";
import { cookies } from "next/headers";
import { preload } from "react-dom";
import BackdropMotion from "@/components/landing/BackdropMotion";
import Chat from "@/components/landing/Chat";
import Designs from "@/components/landing/Designs";
import FinalCta from "@/components/landing/FinalCta";
import HowItWorks from "@/components/landing/HowItWorks";
import PaperToPhone from "@/components/landing/PaperToPhone";
import PhoneHero from "@/components/landing/PhoneHero";
import Offer from "@/components/landing/Offer";
import Plans from "@/components/landing/Plans";
import { landingCopy } from "@/lib/landing-copy";
import { LANG_COOKIE, parseLang } from "@/lib/lang";
import { sampleFor } from "@/lib/sample-wedding";
import { weddingUrl } from "@/lib/site";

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
  // The hero photo is the largest paint: fetch it first.
  preload("/marketing/hero-nepal-1280.avif", {
    as: "image",
    type: "image/avif",
    imageSrcSet: "/marketing/hero-nepal-768.avif 768w, /marketing/hero-nepal-1280.avif 1280w, /marketing/hero-nepal.avif 1344w",
    imageSizes: "100vw",
    fetchPriority: "high",
  });
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const t = landingCopy[lang];
  const sampleUrl = weddingUrl(sampleFor("mangal").slug);
  return (
    <>
      <BackdropMotion />
      <PhoneHero embedSrc="/sample-embed" sampleUrl={sampleUrl} />
      <PaperToPhone />
      <Offer t={t.offer} sampleUrl={sampleUrl} />
      <Chat />
      <HowItWorks />
      <Designs urls={[weddingUrl(sampleFor("chameli").slug), weddingUrl(sampleFor("gulab").slug), weddingUrl(sampleFor("dabu").slug), sampleUrl, weddingUrl(sampleFor("lokta").slug), weddingUrl(sampleFor("mithila").slug), weddingUrl(sampleFor("paubha").slug)]} />
      <Plans t={t.plans} />
      <FinalCta t={t.cta} />
    </>
  );
}
