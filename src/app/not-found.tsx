import { Anek_Devanagari } from "next/font/google";

// Loaded here: the brand font variables are only set on the landing page.
const anek = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  weight: ["400", "600"],
  variable: "--font-anek",
});

export default function NotFound() {
  return (
    <main
      className={`${anek.variable} font-body mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 text-center`}
    >
      <h1 className="text-h3 font-semibold">Page not found</h1>
      <p className="mt-2 text-body">We couldn&rsquo;t find this page. Check the link you were sent.</p>
    </main>
  );
}
