import Link from "next/link";
import { brandFontClasses } from "@/lib/brand-fonts";

// A slim bar over the template, above its own fixed layers (the opening card sits at z-index 50).
export function PreviewBar({ subdomain, published }: { subdomain: string; published: boolean }) {
  return (
    <>
      <div
        role="region"
        aria-label="Preview"
        className={`${brandFontClasses} fixed inset-x-0 top-0 z-[60] flex min-h-12 items-center justify-between gap-3 border-b-2 border-masi bg-patra px-4 py-2 text-caption text-masi`}
      >
        <p className="font-semibold">{published ? "Published" : "Preview, not published"}</p>
        <Link
          href={`/dashboard/w/${subdomain}`}
          className="shrink-0 rounded-md border-2 border-masi px-3 py-1.5 font-semibold hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor"
        >
          ← Back to editor
        </Link>
      </div>
      <div aria-hidden="true" className="h-12" />
    </>
  );
}
