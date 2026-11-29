import { action, exposure } from "./action-helpers.js";
import { hasSensitiveMember } from "./advisory.js";
import { alternativeActions } from "./alternatives.js";
import { formatWhen } from "./forecast.js";
import {
  INDOOR,
  KITCHEN_VENTILATION_REDUCTION,
  N95_REDUCTION,
  ROOM_VOLUME_M3,
  indoorRatio,
  percentCut,
} from "./impact.js";
import type { Action, Profile, Windows } from "./types.js";

/** Inputs the rules need. `level` is the CPCB category level, 0 (Good) to 5 (Severe). */
export interface ActionContext {
  profile: Profile;
  level: number;
  windows: Windows;
  /** Local time of the latest observation, used to say "tomorrow" when needed. */
  observedAt: string;
}

const POOR_LEVEL = 3;
const round2 = (value: number): number => Math.round(value * 100) / 100;
const MODERATE_LEVEL = 2;

function slotAverage(windows: Windows, slot: Profile["preferredSlot"]): number {
  const found = windows.slots.find((s) => s.slot === slot) ?? windows.slots[0];
  return found?.avgPm25 ?? windows.bestHour.pm25;
}

function routineActions({ profile, level, windows, observedAt }: ActionContext): Action[] {
  const best = formatWhen(windows.bestHour.time, observedAt);
  const worst = formatWhen(windows.worstHour.time, observedAt);
  const bestPm = windows.bestHour.pm25;
  const actions: Action[] = [];
  if (profile.outdoorHabit !== "none") {
    const usual = slotAverage(windows, profile.preferredSlot);
    const cut = percentCut(usual, bestPm);
    actions.push(
      action({
        id: "shift-outdoor",
        pillar: "routine",
        title: `Move your ${profile.outdoorHabit} to around ${best}`,
        why: `PM2.5 is forecast to be lowest around ${best}, while your usual ${profile.preferredSlot} slot is smoggier.`,
        impact: exposure(
          cut,
          "About {v} less PM2.5 inhaled during that activity",
          `Forecast PM2.5: ${usual} µg/m³ in your ${profile.preferredSlot} slot, ${bestPm} µg/m³ around ${best}. Inhaled dose = concentration × breathing rate × time, so the cut is 1 − ${bestPm}/${usual}.`,
        ),
      }),
    );
  }
  if (level >= POOR_LEVEL || (level >= MODERATE_LEVEL && hasSensitiveMember(profile))) {
    actions.push(
      action({
        id: "n95",
        pillar: "routine",
        title: "Wear a well-fitted N95 outdoors",
        why: "Cloth and surgical masks leak around the edges; a sealed N95 filters fine smog particles.",
        impact: exposure(
          Math.round(N95_REDUCTION * 100),
          "Roughly {v} less PM2.5 per breath outside",
          `N95s filter 95% of fine particles in the lab; ${Math.round(N95_REDUCTION * 100)}% is assumed in real use to allow for leaks around the face.`,
        ),
        cost: "low",
      }),
    );
  }
  const worstPm = windows.worstHour.pm25;
  const ventCut = percentCut(worstPm, bestPm);
  actions.push(
    action({
      id: "ventilate-best-hour",
      pillar: "routine",
      title: `Air out the home at ${best}, not ${worst}`,
      why: "Homes still need fresh air for cooking fumes and humidity; open windows briefly when outdoor air is cleanest.",
      impact: exposure(
        ventCut,
        "About {v} less smog let in while airing out",
        `Outdoor air brought in carries its PM2.5: ${worstPm} µg/m³ at ${worst} versus ${bestPm} µg/m³ at ${best}, so the cut is 1 − ${bestPm}/${worstPm}.`,
      ),
    }),
  );
  return actions;
}

function purifierAction(profile: Profile): Action {
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const cadr =
    profile.hasPurifier && profile.purifierCadr > 0 ? profile.purifierCadr : INDOOR.defaultCadr;
  const without = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  const withFilter = indoorRatio(INDOOR.airChangesClosed, cadr, volume);
  const cut = percentCut(without, withFilter);
  const needed = Math.round(volume * INDOOR.targetFiltrationAch);
  const basis = `Indoor/outdoor PM2.5 = P·a ÷ (a + k + CADR/V), with penetration P ${INDOOR.penetration}, ${INDOOR.airChangesClosed} air changes an hour (a), deposition k ${INDOOR.deposition}/h, a ${volume} m³ room (V) and CADR ${cadr} m³/h: ${round2(without)} without the filter, ${round2(withFilter)} with it.`;
  if (profile.hasPurifier) {
    return action({
      id: "run-purifier",
      pillar: "indoor",
      title: "Run the purifier in the bedroom with the door shut",
      why: `A ${profile.roomSize} room needs a CADR of about ${needed} m³/h; one closed room gets far cleaner than a whole open house.`,
      impact: exposure(cut, "Indoor PM2.5 in that room about {v} lower", basis),
    });
  }
  return action({
    id: "diy-filter",
    pillar: "indoor",
    title: "Make a DIY filter fan for the bedroom",
    why: `Tape a MERV-13 or HEPA-grade filter to a box or table fan; a ${profile.roomSize} room needs about ${needed} m³/h of clean air.`,
    impact: exposure(cut, "Indoor PM2.5 in that room about {v} lower", basis),
    cost: "low",
  });
}

function indoorActions({ profile }: ActionContext): Action[] {
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const open = indoorRatio(INDOOR.airChangesOpen, 0, volume);
  const closed = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  const actions = [
    purifierAction(profile),
    action({
      id: "seal-windows",
      pillar: "indoor",
      title: "Keep windows shut and seal gaps in smog hours",
      why: "Smog seeps in through gaps; a wet towel under the door and tape on loose frames slow it down. No incense or mosquito coils indoors.",
      impact: exposure(
        percentCut(open, closed),
        "About {v} less outdoor PM2.5 seeping in",
        `Same one-room model as the filter: ${INDOOR.airChangesOpen} air changes an hour with windows open (ratio ${round2(open)}) versus ${INDOOR.airChangesClosed} shut and sealed (ratio ${round2(closed)}).`,
      ),
    }),
  ];
  if (profile.cookingFuel !== "biomass" && profile.cookingFuel !== "kerosene") {
    actions.push(
      action({
        id: "kitchen-exhaust",
        pillar: "indoor",
        title: "Run the chimney or exhaust fan and cover pans",
        why: "Frying and tadka release fine particles; venting at the source stops them spreading through the home.",
        impact: exposure(
          Math.round(KITCHEN_VENTILATION_REDUCTION * 100),
          "About {v} less kitchen PM2.5 while cooking",
          `Kitchen studies with a chimney or exhaust running and lids on pans show roughly ${Math.round(KITCHEN_VENTILATION_REDUCTION * 100)}% lower PM2.5 during cooking; this is a mid-range value.`,
        ),
      }),
    );
  }
  return actions;
}

/**
 * Builds the personalised action list across the three pillars.
 * Every impact value is computed here from the profile and the forecast.
 */
export function buildActions(context: ActionContext): Action[] {
  return [
    ...routineActions(context),
    ...indoorActions(context),
    ...alternativeActions(context.profile),
  ];
}
