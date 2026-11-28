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
const MODERATE_LEVEL = 2;

function slotAverage(windows: Windows, slot: Profile["preferredSlot"]): number {
  const found = windows.slots.find((s) => s.slot === slot) ?? windows.slots[0];
  return found?.avgPm25 ?? windows.bestHour.pm25;
}

function routineActions({ profile, level, windows, observedAt }: ActionContext): Action[] {
  const best = formatWhen(windows.bestHour.time, observedAt);
  const actions: Action[] = [];
  if (profile.outdoorHabit !== "none") {
    const cut = percentCut(slotAverage(windows, profile.preferredSlot), windows.bestHour.pm25);
    actions.push(
      action(
        "shift-outdoor",
        "routine",
        `Move your ${profile.outdoorHabit} to around ${best}`,
        `PM2.5 is forecast to be lowest around ${best}, while your usual ${profile.preferredSlot} slot is smoggier.`,
        exposure(cut, "About {v} less PM2.5 inhaled during that activity"),
      ),
    );
  }
  if (level >= POOR_LEVEL || (level >= MODERATE_LEVEL && hasSensitiveMember(profile))) {
    actions.push(
      action(
        "n95",
        "routine",
        "Wear a well-fitted N95 outdoors",
        "Cloth and surgical masks leak around the edges; a sealed N95 filters fine smog particles.",
        exposure(Math.round(N95_REDUCTION * 100), "Roughly {v} less PM2.5 per breath outside"),
        "low",
      ),
    );
  }
  const ventCut = percentCut(windows.worstHour.pm25, windows.bestHour.pm25);
  actions.push(
    action(
      "ventilate-best-hour",
      "routine",
      `Air out the home at ${best}, not ${formatWhen(windows.worstHour.time, observedAt)}`,
      "Homes still need fresh air for cooking fumes and humidity; open windows briefly when outdoor air is cleanest.",
      exposure(ventCut, "About {v} less smog let in while airing out"),
    ),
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
  if (profile.hasPurifier) {
    return action(
      "run-purifier",
      "indoor",
      "Run the purifier in the bedroom with the door shut",
      `A ${profile.roomSize} room needs a CADR of about ${needed} m³/h; one closed room gets far cleaner than a whole open house.`,
      exposure(cut, "Indoor PM2.5 in that room about {v} lower"),
    );
  }
  return action(
    "diy-filter",
    "indoor",
    "Make a DIY filter fan for the bedroom",
    `Tape a MERV-13 or HEPA-grade filter to a box or table fan; a ${profile.roomSize} room needs about ${needed} m³/h of clean air.`,
    exposure(cut, "Indoor PM2.5 in that room about {v} lower"),
    "low",
  );
}

function indoorActions({ profile }: ActionContext): Action[] {
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const open = indoorRatio(INDOOR.airChangesOpen, 0, volume);
  const closed = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  const actions = [
    purifierAction(profile),
    action(
      "seal-windows",
      "indoor",
      "Keep windows shut and seal gaps in smog hours",
      "Smog seeps in through gaps; a wet towel under the door and tape on loose frames slow it down. No incense or mosquito coils indoors.",
      exposure(percentCut(open, closed), "About {v} less outdoor PM2.5 seeping in"),
    ),
  ];
  if (profile.cookingFuel !== "biomass" && profile.cookingFuel !== "kerosene") {
    actions.push(
      action(
        "kitchen-exhaust",
        "indoor",
        "Run the chimney or exhaust fan and cover pans",
        "Frying and tadka release fine particles; venting at the source stops them spreading through the home.",
        exposure(
          Math.round(KITCHEN_VENTILATION_REDUCTION * 100),
          "About {v} less kitchen PM2.5 while cooking",
        ),
      ),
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
