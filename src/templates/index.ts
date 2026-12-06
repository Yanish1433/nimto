import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { TemplateId, Wedding } from "@/lib/wedding";

export type TemplateEntry = {
  id: TemplateId;
  name: string;
  premium: boolean;
  component: ComponentType<{ wedding: Wedding }>;
};

// Lazy, so a wedding page only loads the CSS and fonts of its own template.
export const templates: Record<TemplateId, TemplateEntry> = {
  sindoor: {
    id: "sindoor",
    name: "Sindoor",
    premium: false,
    component: dynamic(() => import("./sindoor/Sindoor")),
  },
  dabu: {
    id: "dabu",
    name: "Dabu",
    premium: true,
    component: dynamic(() => import("./dabu/Dabu")),
  },
};
