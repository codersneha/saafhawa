import type { Action, CommuteMode, Impact } from "./types.js";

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
export function exposure(value: number, text: string, basis: string): Impact {
  return { metric: "exposure", value, unit: "%", text: text.replace("{v}", `${value}%`), basis };
}

/** Builds a daily CO₂ impact. */
export function co2Saved(value: number, text: string, basis: string): Impact {
  return { metric: "co2", value, unit: "kg CO₂/day", text, basis };
}

/** Builds an action record; cost defaults to free. */
export function action(spec: Omit<Action, "cost"> & { cost?: Action["cost"] }): Action {
  return { cost: "free", ...spec };
}
