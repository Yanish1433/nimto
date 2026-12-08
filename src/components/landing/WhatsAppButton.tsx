"use client";

import { useLang } from "./LangProvider";

/** A floating chat button. It exists only when NEXT_PUBLIC_WHATSAPP (digits with country code) is set. */
export default function WhatsAppButton() {
  const { t } = useLang();
  const number = (process.env.NEXT_PUBLIC_WHATSAPP ?? "").replace(/\D/g, "");
  if (!number) return null;
  return (
    <a className="ld-wa nm-focus" href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3C7 3 3 6.8 3 11.5c0 1.8.6 3.5 1.6 4.9L3.5 20.5l4.3-1.1c1.3.7 2.7 1.1 4.2 1.1 5 0 9-3.8 9-8.5S17 3 12 3Z"
        />
      </svg>
      <span>{t.whatsapp}</span>
    </a>
  );
}
