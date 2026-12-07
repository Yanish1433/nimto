import type { ComponentType } from "react";
import type { TemplateId, Wedding } from "@/lib/wedding";
import Dabu from "./dabu/Dabu";
import Sindoor from "./sindoor/Sindoor";

export type TemplateEntry = {
  id: TemplateId;
  name: string;
  premium: boolean;
  // A few of the template's own colours, for the editor's design picker.
  swatch: readonly string[];
  component: ComponentType<{ wedding: Wedding }>;
};

export const templates: Record<TemplateId, TemplateEntry> = {
  sindoor: { id: "sindoor", name: "Sindoor", premium: false, swatch: ["#b3122e", "#f2a007", "#fbf6ec"], component: Sindoor },
  dabu: { id: "dabu", name: "Dabu", premium: true, swatch: ["#9c3d25", "#d4a43a", "#f7f1e6"], component: Dabu },
};
