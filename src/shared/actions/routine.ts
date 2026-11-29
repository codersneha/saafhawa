/**
 * Daily-routine rules: when to be outside, when to wear a mask, and when to air out the home. Each
 * impact comes from the forecast's cleanest and dirtiest hours.
 */
import { hasSensitiveMember } from "../advisory.js";
import { formatWhen } from "../forecast.js";
import { N95_REDUCTION, percentCut } from "../impact.js";
import type { Profile, Windows } from "../types.js";
import { action, asPercent, exposure, type ActionRule } from "./rule.js";

/** CPCB level from which everyone should mask up outdoors (Poor). */
const POOR_LEVEL = 3;
/** CPCB level from which sensitive people should mask up outdoors (Moderate). */
const MODERATE_LEVEL = 2;

/** Average forecast PM2.5 in the household's usual slot, falling back to the first slot. */
function slotAverage(windows: Windows, slot: Profile["preferredSlot"]): number {
  const found = windows.slots.find((s) => s.slot === slot) ?? windows.slots[0];
  return found?.avgPm25 ?? windows.bestHour.pm25;
}

/** Move the usual outdoor activity to the cleanest forecast hour. */
export const shiftOutdoor: ActionRule = ({ profile, windows, observedAt }) => {
  if (profile.outdoorHabit === "none") return null;
  const best = formatWhen(windows.bestHour.time, observedAt);
  const bestPm = windows.bestHour.pm25;
  const usual = slotAverage(windows, profile.preferredSlot);
  return action({
    id: "shift-outdoor",
    pillar: "routine",
    title: `Move your ${profile.outdoorHabit} to around ${best}`,
    why: `PM2.5 is forecast to be lowest around ${best}, while your usual ${profile.preferredSlot} slot is smoggier.`,
    impact: exposure(
      percentCut(usual, bestPm),
      "About {v} less PM2.5 inhaled during that activity",
      `Forecast PM2.5: ${usual} µg/m³ in your ${profile.preferredSlot} slot, ${bestPm} µg/m³ around ${best}. Inhaled dose = concentration × breathing rate × time, so the cut is 1 − ${bestPm}/${usual}.`,
    ),
  });
};

/** Wear an N95 outdoors when the air is Poor, or Moderate with a sensitive person at home. */
export const wearN95: ActionRule = ({ profile, level }) => {
  const needed = level >= POOR_LEVEL || (level >= MODERATE_LEVEL && hasSensitiveMember(profile));
  if (!needed) return null;
  return action({
    id: "n95",
    pillar: "routine",
    title: "Wear a well-fitted N95 outdoors",
    why: "Cloth and surgical masks leak around the edges; a sealed N95 filters fine smog particles.",
    impact: exposure(
      asPercent(N95_REDUCTION),
      "Roughly {v} less PM2.5 per breath outside",
      `N95s filter 95% of fine particles in the lab; ${asPercent(N95_REDUCTION)}% is assumed in real use to allow for leaks around the face.`,
    ),
    cost: "low",
  });
};

/** Air out the home at the cleanest hour instead of the dirtiest. Always applies. */
export const ventilateAtBestHour: ActionRule = ({ windows, observedAt }) => {
  const best = formatWhen(windows.bestHour.time, observedAt);
  const worst = formatWhen(windows.worstHour.time, observedAt);
  const { pm25: bestPm } = windows.bestHour;
  const { pm25: worstPm } = windows.worstHour;
  return action({
    id: "ventilate-best-hour",
    pillar: "routine",
    title: `Air out the home at ${best}, not ${worst}`,
    why: "Homes still need fresh air for cooking fumes and humidity; open windows briefly when outdoor air is cleanest.",
    impact: exposure(
      percentCut(worstPm, bestPm),
      "About {v} less smog let in while airing out",
      `Outdoor air brought in carries its PM2.5: ${worstPm} µg/m³ at ${worst} versus ${bestPm} µg/m³ at ${best}, so the cut is 1 − ${bestPm}/${worstPm}.`,
    ),
  });
};
