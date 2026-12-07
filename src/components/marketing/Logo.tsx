// The Nimto mark: an envelope flap (an arc over a seal) beside the name in the display face.
export default function Logo() {
  return (
    <span className="mk-logo">
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <rect x="2" y="7" width="24" height="17" rx="3" fill="var(--color-sindoor)" />
        <path d="M2.8 8.2 14 17l11.2-8.8" fill="none" stroke="var(--color-lokta)" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="14" cy="17" r="3.4" fill="var(--color-sayapatri)" />
      </svg>
      <span className="mk-logo__name">Nimto</span>
    </span>
  );
}
