import type { ReactNode } from "react";

export type FaqItem = { q: string; a: ReactNode };

// Questions open in full: no accordion, so every answer is readable and searchable.
export default function Faq({ items }: { items: FaqItem[] }) {
  return (
    <dl className="mk-faq">
      {items.map((item) => (
        <div key={item.q} className="mk-faq__item">
          <dt className="mk-faq__q">{item.q}</dt>
          <dd className="mk-faq__a">{item.a}</dd>
        </div>
      ))}
    </dl>
  );
}
