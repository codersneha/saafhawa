/**
 * Daily inhaled-dose model for the main adult: outdoor activity, commute and time at home, each as
 * concentration × breathing rate × hours × the share actually breathed. Comparing the dose with and
 * without the plan gives the headline exposure cut.
 */
import {
  BREATHING_M3_PER_HOUR,
  HABIT_BREATHING,
  INDOOR,
  MODE_BREATHING,
  MODE_EXPOSURE_FACTOR,
  N95_REDUCTION,
  ROOM_VOLUME_M3,
  indoorRatio,
  inhaledDose,
} from "./impact.js";
import type { Profile, Windows } from "./types.js";

const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
/** Hours a person spends asleep in the filtered bedroom. */
const SLEEP_HOURS = 8;

/** What the dose model needs: the household, the day's PM2.5, the forecast and mask advice. */
export interface DoseContext {
  profile: Profile;
  pm25: number;
  windows: Windows;
  maskAdvised: boolean;
}

/** Share of PM2.5 still breathed through a mask, 1 when no mask is worn. */
const maskFactor = (c: DoseContext, followPlan: boolean): number =>
  followPlan && c.maskAdvised ? 1 - N95_REDUCTION : 1;

const outdoorHours = (profile: Profile): number =>
  profile.outdoorHabit === "none" ? 0 : profile.outdoorMinutes / MINUTES_PER_HOUR;

const commuteHours = (profile: Profile): number =>
  profile.commuteMode === "none" ? 0 : (profile.commuteMinutes * 2) / MINUTES_PER_HOUR;

/** Outdoor activity: the plan moves it to the cleanest hour if that is cleaner than the usual slot. */
function outdoorDose(c: DoseContext, followPlan: boolean): number {
  const { profile, windows } = c;
  const usual = windows.slots.find((s) => s.slot === profile.preferredSlot)?.avgPm25 ?? c.pm25;
  return inhaledDose({
    concentration: followPlan ? Math.min(usual, windows.bestHour.pm25) : usual,
    breathing: HABIT_BREATHING[profile.outdoorHabit],
    hours: outdoorHours(profile),
    factor: maskFactor(c, followPlan),
  });
}

/** Commute: in-vehicle concentration relative to the city average, masked if advised. */
function commuteDose(c: DoseContext, followPlan: boolean): number {
  const mode = c.profile.commuteMode;
  return inhaledDose({
    concentration: c.pm25,
    breathing: MODE_BREATHING[mode],
    hours: commuteHours(c.profile),
    factor: MODE_EXPOSURE_FACTOR[mode] * maskFactor(c, followPlan),
  });
}

/**
 * Time at home. Following the plan runs a filter in one closed bedroom, so it only counts for the
 * hours spent asleep there; the rest of the time at home is unfiltered.
 */
function homeDose(c: DoseContext, followPlan: boolean): number {
  const { profile } = c;
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const cadr = followPlan ? Math.max(profile.purifierCadr, INDOOR.defaultCadr) : 0;
  const hours = Math.max(0, HOURS_PER_DAY - outdoorHours(profile) - commuteHours(profile));
  const filteredHours = Math.min(SLEEP_HOURS, hours);
  const unfiltered = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  const filtered = indoorRatio(INDOOR.airChangesClosed, cadr, volume);
  const factor = (filteredHours * filtered + (hours - filteredHours) * unfiltered) / (hours || 1);
  return inhaledDose({
    concentration: c.pm25,
    breathing: BREATHING_M3_PER_HOUR.resting,
    hours,
    factor,
  });
}

/** Daily inhaled PM2.5 dose for the main adult in µg, before or after following the plan. */
export function dailyDose(context: DoseContext, followPlan: boolean): number {
  return (
    outdoorDose(context, followPlan) +
    commuteDose(context, followPlan) +
    homeDose(context, followPlan)
  );
}
