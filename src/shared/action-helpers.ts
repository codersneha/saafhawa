import type { Action, CommuteMode, Impact, Pillar } from "./types.js";

export const MODE_LABEL: Record<CommuteMode, string> = {
  none: "no commute",
  car: "car",
  two_wheeler: "two-wheeler",
  auto: "auto-rickshaw",
  bus: "bus",
  metro: "metro",
  walk: "walking",
  cycle: "cycling",
};

/** Builds an exposure impact, filling `{v}` in the template with the percentage. */
export function exposure(value: number, text: string): Impact {
  return { metric: "exposure", value, unit: "%", text: text.replace("{v}", `${value}%`) };
}

/** Builds an action record; cost defaults to free. */
export function action(
  id: string,
  pillar: Pillar,
  title: string,
  why: string,
  impact: Impact,
  cost: Action["cost"] = "free",
): Action {
  return { id, pillar, title, why, impact, cost };
}
