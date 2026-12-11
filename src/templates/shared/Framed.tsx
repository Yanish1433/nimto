import { cloneElement, type CSSProperties, type ReactElement } from "react";
import { framingStyle } from "../../lib/framing";
import type { WeddingPhoto } from "../../lib/wedding";
import { OWN_RATIO, ownRatio } from "../photo-slots";

// Applies the couple's framing to a template's <img> (which must be object-fit: cover to be framed).
// Unframed, the <img> comes back untouched. Zoomed, it gets a box that clips it (.tp-clip in shared.css).
// own: a slot with no fixed shape (Mithila and Paubha covers); only very wide or tall pictures are cropped.
export default function Framed({
  photo,
  own = false,
  children,
}: {
  photo: WeddingPhoto;
  own?: boolean;
  children: ReactElement<{ style?: CSSProperties }>;
}) {
  const framing = framingStyle(photo.framing);
  const ratio = photo.width / photo.height;
  const extreme = own && (ratio < OWN_RATIO.min || ratio > OWN_RATIO.max);
  if (!framing && !extreme) return children;
  const style = { ...(extreme && { aspectRatio: String(ownRatio(photo.width, photo.height)), objectFit: "cover" as const }), ...framing };
  const img = cloneElement(children, { style });
  return photo.framing && photo.framing.zoom > 1 ? <span className="tp-clip">{img}</span> : img;
}
