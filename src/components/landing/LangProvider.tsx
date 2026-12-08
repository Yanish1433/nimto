"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { landingCopy, type LandingCopy } from "@/lib/landing-copy";
import { LANG_COOKIE, type Lang } from "@/lib/lang";

type Ctx = { lang: Lang; t: LandingCopy; setLang: (l: Lang) => void };
const LangContext = createContext<Ctx | null>(null);

/** The page language, read from the cookie on the server and kept here. Switching writes the cookie and refreshes. */
export default function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const router = useRouter();
  const lang = initial;

  // <html lang> follows the page language (the wrapper div in the layout carries it too).
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback(
    (next: Lang) => {
      document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    },
    [router],
  );

  const value = useMemo(() => ({ lang, t: landingCopy[lang], setLang }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): Ctx {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang needs a LangProvider");
  return ctx;
}
