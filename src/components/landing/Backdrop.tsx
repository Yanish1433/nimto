// A section's painted background: stacked, decorative layers behind its content. Pure markup; the colours,
// textures and the pattern live in backdrop.css, the scroll-linked drift in BackdropMotion.
// .mdl is this section's window onto the one travelling mandala (mandala-travel.ts). It must stay a direct child of
// .bgx: a transform on any ancestor would stop it being fixed to the screen.
export default function Backdrop({ tone }: { tone: "offer" | "chat" | "steps" | "designs" | "plans" }) {
  return (
    <div className={`bgx bgx--${tone}`} aria-hidden="true">
      <span className="bgx__mesh bgx__mesh--a" data-bgx="-6" />
      <span className="bgx__mesh bgx__mesh--b" data-bgx="8" />
      <span className="bgx__weave" data-bgx="-3" />
      <span className={tone === "offer" || tone === "plans" ? "mdl" : "mdl mdl--white"}>
        <span className="mdl__glow" />
      </span>
      <span className="bgx__lights" />
      <span className="bgx__edge" />
    </div>
  );
}
