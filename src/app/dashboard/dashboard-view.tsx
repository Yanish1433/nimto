import Link from "next/link";
import { marketingFontVars } from "@/components/marketing/fonts";
import { editorPath, type PickedDesign } from "@/lib/design-intent";
import "../app.css";
import { signOut } from "./actions";
import { ClaimForm } from "./claim-form";

export type DashboardWedding = { subdomain: string; status: string };

// The signed-in dashboard, separate from the page so its layout can be rendered without a session.
export function DashboardView({
  email,
  weddings,
  rootDomain,
  design = null,
}: {
  email: string;
  weddings: DashboardWedding[];
  rootDomain: string;
  // Picked on the marketing site. Nothing is changed until the couple chooses where it goes.
  design?: PickedDesign | null;
}) {
  const proto = rootDomain.startsWith("localhost") ? "http" : "https";
  return (
    <div
      className={`${marketingFontVars} app-root app-bg relative min-h-screen`}
    >
      <main className="mx-auto max-w-xl px-4 py-10 text-body leading-relaxed sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="font-display text-h3 leading-none text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2a20c]"
          >
            Nimto
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-11 rounded-xl border-2 border-white/60 px-4 py-2 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2a20c]"
            >
              Sign out
            </button>
          </form>
        </header>
        <p className="mt-6 break-all text-caption text-white/80">
          Signed in as {email}
        </p>

        <section aria-labelledby="weddings-heading" className="mt-8">
          <h1
            id="weddings-heading"
            className="font-display text-h2 leading-tight text-white"
          >
            Your weddings
          </h1>
          {design && weddings.length > 0 && (
            <p className="mt-3 text-white">
              You picked <strong>{design.name}</strong>. Choose the wedding to use it on, or claim a new address below.
            </p>
          )}
          {weddings.length === 0 ? (
            <p className="mt-3 text-white/90">
              No wedding yet. Claim an address below to start one.
            </p>
          ) : (
            <ul className="mt-4 app-card divide-y divide-masi/10 overflow-hidden">
              {weddings.map((w) => (
                <li
                  key={w.subdomain}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <a
                    href={`${proto}://${w.subdomain}.${rootDomain}`}
                    className="font-semibold break-all underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
                  >
                    {w.subdomain}.{rootDomain}
                  </a>
                  <span className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-0.5 text-caption font-semibold ${w.status === "published" ? "bg-pati text-patra" : "bg-lokta text-masi"}`}
                    >
                      {w.status === "published" ? "Published" : "Draft"}
                    </span>
                    <Link
                      href={editorPath(w.subdomain, design?.id)}
                      className="app-btn inline-flex min-h-11 items-center px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a20c]"
                    >
                      {design ? "Use here" : "Edit"}
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="claim-heading"
          className="app-card mt-10 p-5 sm:p-6"
        >
          <h2 id="claim-heading" className="font-display text-h3 leading-tight">
            Claim your wedding address
          </h2>
          <ClaimForm rootDomain={rootDomain} design={design} />
        </section>
      </main>
    </div>
  );
}
