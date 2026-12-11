import type { TemplateId } from "@/lib/wedding";

// The designs a couple can pick, in the picker's order (Sindoor is retired and not offered). Kept apart from
// ./index.ts so pages that only need the ids don't pull in every design's CSS and fonts.
export const PICKER_IDS = ["dabu", "chameli", "gulab", "mangal", "lokta", "mithila", "paubha"] as const satisfies readonly TemplateId[];
