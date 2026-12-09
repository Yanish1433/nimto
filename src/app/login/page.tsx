import type { Metadata } from "next";
import Link from "next/link";
import { marketingFontVars } from "@/components/marketing/fonts";
import { safeNext } from "@/lib/safe-next";
import "../app.css";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · Nimto" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <main
      className={`${marketingFontVars} app-root app-bg relative flex min-h-screen flex-col overflow-hidden lg:grid lg:grid-cols-[1.1fr_1fr]`}
    >
      <section className="relative isolate flex h-44 items-end overflow-hidden px-6 pb-5 sm:h-56 lg:h-auto lg:min-h-screen lg:px-14 lg:pb-14">
        <picture>
          <source
            type="image/avif"
            srcSet="/marketing/hero-nepal-768.avif 768w, /marketing/hero-nepal-1280.avif 1280w"
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
          <img
            src="/marketing/hero-nepal-768.webp"
            srcSet="/marketing/hero-nepal-768.webp 768w, /marketing/hero-nepal-1280.webp 1280w"
            sizes="(min-width: 1024px) 55vw, 100vw"
            alt=""
            className="absolute inset-0 -z-20 size-full object-cover"
            decoding="async"
          />
        </picture>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(28_15_31/0.55),rgb(28_15_31/0.9))] lg:bg-[linear-gradient(90deg,rgb(28_15_31/0.35),rgb(28_15_31/0.92))]"
        />
        <div className="app-rise relative text-white">
          <Link
            href="/"
            className="font-display text-3xl leading-none text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2a20c]"
          >
            Nimto
          </Link>
          <p className="mt-3 max-w-md font-display text-xl leading-snug sm:text-2xl lg:mt-6 lg:text-4xl">
            Your wedding invitation, ready to share.
          </p>
          <p className="mt-2 hidden max-w-sm text-white/85 lg:block">
            Add your names, the day and the photos. Send one link to every
            guest.
          </p>
        </div>
      </section>
      <section className="relative z-10 flex flex-1 items-start justify-center px-4 pb-10 pt-6 sm:px-6 lg:items-center lg:py-12">
        <div
          className="app-rise app-card w-full max-w-md p-5 sm:p-8"
          style={{ animationDelay: "120ms" }}
        >
          <LoginForm
            next={safeNext(typeof next === "string" ? next : null)}
            linkError={error === "link"}
          />
        </div>
      </section>
    </main>
  );
}
