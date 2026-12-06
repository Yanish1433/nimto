import type { ComponentType } from "react";
import type { TemplateId, Wedding } from "@/lib/wedding";
import Dabu from "./dabu/Dabu";
import Sindoor from "./sindoor/Sindoor";

export type TemplateEntry = {
  id: TemplateId;
  name: string;
  premium: boolean;
  component: ComponentType<{ wedding: Wedding }>;
};

export const templates: Record<TemplateId, TemplateEntry> = {
  sindoor: { id: "sindoor", name: "Sindoor", premium: false, component: Sindoor },
  dabu: { id: "dabu", name: "Dabu", premium: true, component: Dabu },
};
