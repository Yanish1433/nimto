import type { ComponentType } from "react";
import type { TemplateId, Wedding } from "@/lib/wedding";
import Chameli from "./chameli/Chameli";
import Dabu from "./dabu/Dabu";
import Gulab from "./gulab/Gulab";
import Lokta from "./lokta/Lokta";
import Mangal from "./mangal/Mangal";
import Mithila from "./mithila/Mithila";
import Paubha from "./paubha/Paubha";
import Sindoor from "./sindoor/Sindoor";

export type TemplateEntry = {
  id: TemplateId;
  name: string;
  premium: boolean;
  // Kept so existing weddings still render, but the editor's design picker doesn't offer it.
  hidden?: boolean;
  // A few of the template's own colours, for the editor's design picker.
  swatch: readonly string[];
  // preview: the editor and the picker show the card without opening animations or motion (the premium designs use it).
  component: ComponentType<{ wedding: Wedding; preview?: boolean }>;
};

export const templates: Record<TemplateId, TemplateEntry> = {
  sindoor: { id: "sindoor", name: "Sindoor", premium: false, hidden: true, swatch: ["#b3122e", "#f2a007", "#fbf6ec"], component: Sindoor },
  dabu: { id: "dabu", name: "Dabu", premium: false, swatch: ["#9c3d25", "#6f2815", "#d4a43a"], component: Dabu },
  chameli: { id: "chameli", name: "Chameli", premium: false, swatch: ["#0f6b3f", "#b8892c", "#ffffff"], component: Chameli },
  gulab: { id: "gulab", name: "Gulab Arch", premium: false, swatch: ["#7a1233", "#d6336c", "#c9a14a"], component: Gulab },
  // The first premium design: locked in the picker until the wedding is paid (and in the database, 0008_premium_mangal.sql).
  mangal: { id: "mangal", name: "Mangal", premium: true, swatch: ["#7d0f1e", "#e2b257", "#f29a1c"], component: Mangal },
  // Premium too (0009_premium_lokta.sql).
  lokta: { id: "lokta", name: "Lokta", premium: true, swatch: ["#173a2b", "#e5bd62", "#4a2d1c"], component: Lokta },
  // Premium too (0010_premium_mithila.sql).
  mithila: { id: "mithila", name: "Mithila", premium: true, swatch: ["#c8102e", "#f2b705", "#1f3a93"], component: Mithila },
  // Premium too (0011_premium_paubha.sql).
  paubha: { id: "paubha", name: "Paubha", premium: true, swatch: ["#1f3c88", "#b8322a", "#d4a43a"], component: Paubha },
};

// New weddings start here (supabase/migrations/0005_free_templates.sql sets the same default).
export const DEFAULT_TEMPLATE: TemplateId = "chameli";

// What the editor's design picker lists, in order.
export const pickerTemplates: TemplateEntry[] = (["dabu", "chameli", "gulab", "mangal", "lokta", "mithila", "paubha"] as const).map((id) => templates[id]);
