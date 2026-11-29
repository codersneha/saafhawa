/**
 * The contract every action rule follows, and the builders rules use so every action and impact is
 * created the same way. A rule looks at the household and the forecast and returns one action, or
 * null when the action does not apply.
 */
import type { Action, CommuteMode, Impact, Profile, Windows } from "../types.js";

/** Inputs the rules need. `level` is the CPCB category level, 0 (Good) to 5 (Severe). */
export interface ActionContext {
  profile: Profile;
  level: number;
  windows: Windows;
  /** Local time of the latest observation, used to say "tomorrow" when needed. */
  observedAt: string;
}

/** One recommendation: the action for this household, or null when it does not apply. */
export type ActionRule = (context: ActionContext) => Action | null;

/** Lower-case commute mode names used inside action sentences. */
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

/** A fraction such as 0.75 as a whole percentage (75). */
export const asPercent = (fraction: number): number => Math.round(fraction * 100);
