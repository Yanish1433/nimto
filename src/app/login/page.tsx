import type { Metadata } from "next";
import Link from "next/link";
import { brandFontClasses } from "@/lib/brand-fonts";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · Nimto" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <main className={`${brandFontClasses} mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12 text-body leading-relaxed`}>
      <Link href="/" className="font-display text-h3 leading-none font-semibold text-sindoor focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-masi">
        Nimto
      </Link>
      <h1 className="mt-8 font-display text-h2 leading-tight font-semibold">Sign in</h1>
      <p className="mt-2">We&rsquo;ll email you a link. No password to remember.</p>
      <LoginForm next={safeNext(typeof next === "string" ? next : null)} linkError={error === "link"} />
    </main>
  );
}
