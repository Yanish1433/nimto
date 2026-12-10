"use client";

import { useEffect, useRef } from "react";

// A template root carries data-tpl and data-lang ("en" | "ne"). Both scripts are in the HTML; shared.css hides
// the one that isn't chosen, so the page needs no JavaScript to read and search engines see both.
// Opening the page with ?lang=ne starts it in Nepali.
// initial: the language the template root starts in (its data-lang).
export default function LangToggle({ initial = "en" }: { initial?: "en" | "ne" }) {
  const ref = useRef<HTMLDivElement>(null);

  function apply(lang: "en" | "ne") {
    const box = ref.current;
    if (!box) return;
    box.closest("[data-tpl]")?.setAttribute("data-lang", lang);
    box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "ne" || q === "en") apply(q);
  }, []);

  return (
    <div ref={ref} className="tp-lang" role="group" aria-label="Language">
      <button type="button" data-lang="en" aria-pressed={initial === "en"} onClick={() => apply("en")}>
        EN
      </button>
      <button type="button" data-lang="ne" lang="ne" aria-pressed={initial === "ne"} onClick={() => apply("ne")}>
        नेपाली
      </button>
    </div>
  );
}
