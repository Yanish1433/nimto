import type { TemplateId } from "../../lib/wedding";
import chameli from "../chameli/og";
import dabu from "../dabu/og";
import gulab from "../gulab/og";
import lokta from "../lokta/og";
import mangal from "../mangal/og";
import mithila from "../mithila/og";
import paubha from "../paubha/og";
import sindoor from "../sindoor/og";
import type { OgCard } from "./card";

// A new template adds its own card here. One without an entry gets the generic card.
// Sindoor is hidden from the picker but existing weddings use it, so it has one too.
export const ogCards: Partial<Record<TemplateId, OgCard>> = { sindoor, dabu, chameli, gulab, mangal, lokta, mithila, paubha };

export function ogCardFor(template: TemplateId): OgCard | undefined {
  return Object.hasOwn(ogCards, template) ? ogCards[template] : undefined;
}
