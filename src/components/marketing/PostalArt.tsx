// Decorative postal art for /about and /contact. Every piece is aria-hidden and carries only words that are already
// on the page: the real text stays in the headings and paragraphs. Styles: ./about-contact.css (ac- prefix).

// A round ink postmark with a word across it. Place it with the outer transform; the inner group stamps in.
function Postmark({ x, y, tilt, word, order }: { x: number; y: number; tilt: number; word: string; order: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <g className="ac-mark" style={{ animationDelay: `${500 + order * 220}ms` }}>
        <circle className="ac-mark__paper" r="56" />
        <circle className="ac-mark__ring" r="56" />
        <circle className="ac-mark__ring ac-mark__ring--thin" r="47" />
        <path className="ac-mark__ring ac-mark__ring--thin" d="M-40 -17H40M-40 17H40" />
        <text className="ac-mark__word" y="8">
          {word}
        </text>
        <path className="ac-mark__dots" d="M-16 -31H16M-16 31H16" />
      </g>
    </g>
  );
}

// The addressed side of an envelope: a stamp in the corner, ruled address lines, then the postmarks.
export function PostedEnvelope({ marks, airmail = false }: { marks: string[]; airmail?: boolean }) {
  const spots =
    marks.length > 1
      ? [
          { x: 108, y: 98, tilt: -12 },
          { x: 300, y: 76, tilt: 8 },
          { x: 178, y: 214, tilt: 5 },
        ]
      : [{ x: 296, y: 92, tilt: -9 }];

  return (
    <div className="ac-envelope" aria-hidden="true">
      <div className={airmail ? "ac-envelope__paper ac-envelope__paper--airmail" : "ac-envelope__paper"} />
      <svg className="ac-envelope__ink" viewBox="0 0 480 320" focusable="false">
        <path className="ac-envelope__fold" d="M18 20 240 168 462 20" />
        {/* The stamp: perforations are paper-coloured dots punched along its edge. */}
        <g transform="translate(358 36) rotate(4)">
          <rect className="ac-stamp__paper" width="86" height="104" />
          <rect className="ac-stamp__perf" width="86" height="104" />
          <rect className="ac-stamp__field" x="10" y="10" width="66" height="84" />
          <path className="ac-stamp__glyph" d="M22 38h42v30H22zM22 40l21 17 21-17" />
          <circle className="ac-stamp__sun" cx="43" cy="80" r="6" />
        </g>
        <path className="ac-cancel" d="M300 58q12-9 24 0t24 0 24 0 24 0M300 74q12-9 24 0t24 0 24 0 24 0M300 90q12-9 24 0t24 0 24 0 24 0" />
        <path className="ac-envelope__address" d="M250 214H420M250 242H398M250 270H374" />
        {marks.map((word, i) => (
          <Postmark key={word} {...spots[i % spots.length]} word={word} order={i} />
        ))}
      </svg>
    </div>
  );
}

// Printed cards in a stack. The struck line is the time that changed after printing.
export function PrintedCards() {
  return (
    <div className="ac-cards" aria-hidden="true">
      <div className="ac-card ac-card--back" />
      <div className="ac-card ac-card--mid" />
      <svg className="ac-card ac-card--front" viewBox="0 0 240 320" focusable="false">
        <rect className="ac-card__frame" x="14" y="14" width="212" height="292" />
        <rect className="ac-card__frame ac-card__frame--thin" x="22" y="22" width="196" height="276" />
        <path className="ac-card__knot" d="M120 46l22 22-22 22-22-22zM106 56l28 28M134 56l-28 28" />
        <path className="ac-card__title" d="M62 128H178" />
        <path className="ac-card__line" d="M54 156H186M72 174H168" />
        <path className="ac-card__line" d="M80 214H160" />
        <path className="ac-card__strike" d="M66 219q30-11 54-5t56-9" />
        <path className="ac-card__line" d="M58 238H182M88 256H152" />
      </svg>
    </div>
  );
}

// Four ceremony tags on one string, each with room for its date in AD and in BS.
export function CeremonyTags({ names }: { names: string[] }) {
  return (
    <div className="ac-tags" aria-hidden="true">
      <ul className="ac-tags__row">
        {names.map((name) => (
          <li key={name} className="ac-tag">
            <span className="ac-tag__body">
              <span className="ac-tag__name">{name}</span>
              <span className="ac-tag__date">
                AD<i />
              </span>
              <span className="ac-tag__date">
                BS<i />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// One leg of the dashed route between two sections; from and to are percentages of the wrap's width. The solid
// path in the mask draws itself with the scroll and uncovers the dashes.
export function RouteLeg({ id, from, to }: { id: string; from: number; to: number }) {
  const d = `M${from} 0C${from} 62 ${to} 38 ${to} 100`;
  return (
    <div className="ac-leg nm-wrap" aria-hidden="true">
      <svg className="ac-leg__line" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
        <mask id={id} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120">
          <path className="ac-leg__draw" d={d} pathLength={1} />
        </mask>
        <path className="ac-leg__dash" d={d} mask={`url(#${id})`} />
      </svg>
      <svg className="ac-leg__mark" style={{ left: `${(from + to) / 2}%` }} viewBox="0 0 96 48" focusable="false">
        <circle cx="24" cy="24" r="21" />
        <circle cx="24" cy="24" r="14" />
        <path d="M46 14q8-6 16 0t16 0 16 0M46 24q8-6 16 0t16 0 16 0M46 34q8-6 16 0t16 0 16 0" />
      </svg>
    </div>
  );
}

export function WaxSeal() {
  return (
    <span className="ac-seal" aria-hidden="true">
      <span lang="ne">न</span>
    </span>
  );
}

const GLYPHS: Record<string, string> = {
  email: "M3 6h18v12H3zM3 7l9 7 9-7",
  whatsapp: "M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5zM9 8.5c0 3.5 3 6.5 6.5 6.5",
  facebook: "M14.5 21v-8h3l.5-3.5h-3.5V8c0-1.2.6-2 2.2-2H18V3.2c-.5-.1-1.5-.2-2.6-.2-2.6 0-4.4 1.6-4.4 4.4v2.1H8V13h3v8",
  instagram: "M8 3.5h8a4.5 4.5 0 0 1 4.5 4.5v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5zM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zM17 7h.01",
};

// The stamp on a contact postcard: the channel's glyph inside a perforated edge.
export function ChannelStamp({ channel }: { channel: string }) {
  return (
    <span className="ac-post__stamp" aria-hidden="true">
      <span className="ac-post__perf">
        <span className="ac-post__field">
          <svg viewBox="0 0 24 24" focusable="false">
            <path d={GLYPHS[channel] ?? GLYPHS.email} />
          </svg>
        </span>
      </span>
      <svg className="ac-post__cancel" viewBox="0 0 64 36" focusable="false">
        <path d="M0 8q8-6 16 0t16 0 16 0 16 0M0 18q8-6 16 0t16 0 16 0 16 0M0 28q8-6 16 0t16 0 16 0 16 0" />
      </svg>
    </span>
  );
}
