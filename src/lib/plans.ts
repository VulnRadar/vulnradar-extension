// Plan id -> display name. Mirrors lib/billing/catalog.ts in the main
// app (free -> "Free", pro -> "Pro", etc). The extension is a separate
// build target and cannot import from the main app's source tree, so this
// local map is the deliberate way to keep the same 4 known plan ids in sync
// with their real display names, not a workaround.

import type { Plan } from "./types";

export const PLAN_LABEL: Record<Plan, string> = {
  free: "Free",
  pro: "Pro",
  team: "Team",
  business: "Business",
};

export function planLabel(plan: Plan): string {
  return PLAN_LABEL[plan] ?? plan;
}
