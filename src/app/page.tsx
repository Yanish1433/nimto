import { Anek_Devanagari, Eczar } from "next/font/google";
import { headers } from "next/headers";
import { sampleWedding } from "@/lib/sample-wedding";

// Loaded here, not in the root layout, so wedding pages never download the brand fonts.
const eczar = Eczar({
  subsets: ["latin", "devanagari"],
  weight: ["600"],
  variable: "--font-eczar",
});
const anek = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  weight: ["400", "600"],
  variable: "--font-anek",
});

// The sample wedding lives one subdomain below whatever host served this page.
async function sampleWeddingUrl() {
  const h = await headers();
  const host = (h.get("host") ?? "localhost:3000").replace(/^www\./, "");
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${sampleWedding.slug}.${host}`;
}

export default async function Home() {
  const sampleUrl = await sampleWeddingUrl();
  const { couple, date, events } = sampleWedding;

  return (
    <main
      className={`${eczar.variable} ${anek.variable} font-body mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-12 px-6 py-12 text-body leading-relaxed md:flex-row md:items-center md:gap-16`}
    >
      <div className="md:flex-1">
        <h1 className="font-display text-h1 leading-none font-semibold text-sindoor">Nimto</h1>
        <p className="mt-6 max-w-md text-h3 leading-snug font-display font-semibold">
          Your nimto, one link. Know who&rsquo;s coming to each ceremony.
        </p>
        <p lang="ne" className="mt-4 text-lead leading-loose">
          तपाईंको निम्तो, एउटै लिंकमा।
        </p>
        <a
          href={sampleUrl}
          className="mt-8 inline-block rounded-md bg-sindoor px-6 py-3 font-semibold text-patra underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-masi"
        >
          See a sample wedding
        </a>
      </div>

      {/* Static mock of the sample wedding on a phone. Decorative: the real page is one link away. */}
      <div
        aria-hidden="true"
        className="mx-auto w-64 shrink-0 rounded-[2rem] border-8 border-masi bg-patra"
      >
        <div className="rounded-t-3xl bg-sindoor px-4 pt-6 pb-8 text-center text-patra">
          <div className="mb-4 border-t-8 border-dotted border-sayapatri" />
          <p lang="ne" className="text-caption">शुभ विवाह</p>
          <p lang="ne" className="mt-1 font-display text-h3 leading-tight">
            {couple.first.ne} र {couple.second.ne}
          </p>
          <p className="mt-1 text-caption">{date.ad}</p>
        </div>
        <ul className="space-y-3 px-4 py-4 text-caption">
          {events.map((e) => (
            <li key={e.id} className="border-b border-masi/20 pb-3 last:border-0 last:pb-0">
              <p className="font-semibold">{e.name}</p>
              <p>{e.time}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
