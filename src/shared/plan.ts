import { buildActions } from "./actions.js";
import { carSwapSavings } from "./alternatives.js";
import { buildAdvisory } from "./advisory.js";
import { categoryLevel, computeCpcbAqi, trailingMean } from "./cpcb.js";
import { analyseWindows, assessSmogTrap } from "./forecast.js";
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
  percentCut,
  round1,
} from "./impact.js";
import type { AirReading, Place, PlanFacts, Profile, Totals, Windows } from "./types.js";

/** WHO 2021 24-hour PM2.5 guideline in µg/m³. */
export const WHO_PM25_24H = 15;
/** µg/m³ of PM2.5 breathed for a day that roughly equals one cigarette (Berkeley Earth, 2015). */
export const PM25_PER_CIGARETTE = 22;
const HOURS_PER_DAY = 24;
/** Hours a person spends asleep in the filtered bedroom. */
export const SLEEP_HOURS = 8;

export class InsufficientDataError extends Error {
  constructor() {
    super("The air-quality forecast for this place has no usable PM2.5 data right now.");
    this.name = "InsufficientDataError";
  }
}

interface DoseContext {
  profile: Profile;
  pm25: number;
  windows: Windows;
  maskAdvised: boolean;
}

interface DayDose {
  outdoor: number;
  commute: number;
  home: number;
}

/** Daily inhaled PM2.5 dose for the main adult, before or after following the plan. */
function dailyDose(context: DoseContext, followPlan: boolean): DayDose {
  const { profile, pm25, windows, maskAdvised } = context;
  const masked = followPlan && maskAdvised ? 1 - N95_REDUCTION : 1;
  const outdoorHours = profile.outdoorHabit === "none" ? 0 : profile.outdoorMinutes / 60;
  const usual = windows.slots.find((s) => s.slot === profile.preferredSlot)?.avgPm25 ?? pm25;
  const outdoorC = followPlan ? Math.min(usual, windows.bestHour.pm25) : usual;
  const commuteHours = profile.commuteMode === "none" ? 0 : (profile.commuteMinutes * 2) / 60;
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const cadr = followPlan ? Math.max(profile.purifierCadr, INDOOR.defaultCadr) : 0;
  const homeHours = Math.max(0, HOURS_PER_DAY - outdoorHours - commuteHours);
  // The filter cleans one closed bedroom, so it only counts for the hours spent asleep there.
  const filteredHours = Math.min(SLEEP_HOURS, homeHours);
  const unfiltered = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  const filtered = indoorRatio(INDOOR.airChangesClosed, cadr, volume);
  const homeFactor =
    (filteredHours * filtered + (homeHours - filteredHours) * unfiltered) / (homeHours || 1);
  return {
    outdoor: inhaledDose(outdoorC, HABIT_BREATHING[profile.outdoorHabit], outdoorHours, masked),
    commute: inhaledDose(
      pm25,
      MODE_BREATHING[profile.commuteMode],
      commuteHours,
      MODE_EXPOSURE_FACTOR[profile.commuteMode] * masked,
    ),
    home: inhaledDose(pm25, BREATHING_M3_PER_HOUR.resting, homeHours, homeFactor),
  };
}

/**
 * Totals if the household follows today's plan: exposure cut from the dose model, CO₂ and
 * money from the commute swap. Purchases (cleaner stoves, heaters) are not counted.
 */
export function computeTotals(context: DoseContext): Totals {
  const { profile } = context;
  const sum = (d: DayDose): number => d.outdoor + d.commute + d.home;
  const before = sum(dailyDose(context, false));
  const after = sum(dailyDose(context, true));
  const savings = profile.commuteMode === "car" ? carSwapSavings(profile.commuteKm) : null;
  return {
    exposureCutPct: percentCut(before, after),
    co2KgPerDay: savings?.co2 ?? 0,
    rupeesPerMonth: savings?.rupees ?? 0,
  };
}

/**
 * Turns a raw air reading and a household profile into every fact the app shows.
 * @throws {InsufficientDataError} When the forecast has no PM2.5 values to plan with.
 */
export function buildFacts(place: Place, reading: AirReading, profile: Profile): PlanFacts {
  const windows = analyseWindows(reading.hourly, reading.observedAt);
  const pm25Now = reading.current.pm25;
  if (!windows || pm25Now === null) throw new InsufficientDataError();

  const cpcb = computeCpcbAqi(reading.hourly, reading.current, reading.observedAt);
  const pm25Avg24h = Math.round(
    trailingMean(reading.hourly, "pm25", HOURS_PER_DAY, reading.observedAt) ?? pm25Now,
  );
  const level = categoryLevel(cpcb.category);
  const actions = buildActions({ profile, level, windows, observedAt: reading.observedAt });
  const maskAdvised = actions.some((a) => a.id === "n95");
  return {
    place,
    air: {
      cpcb,
      usAqi: reading.current.usAqi,
      pm25Now: Math.round(pm25Now),
      pm25Avg24h,
      whoMultiple: round1(pm25Avg24h / WHO_PM25_24H),
      cigarettes: round1(pm25Avg24h / PM25_PER_CIGARETTE),
      observedAt: reading.observedAt,
      source: reading.source,
    },
    advisory: buildAdvisory(cpcb.category, profile),
    smogTrap: assessSmogTrap(reading.hourly, reading.observedAt),
    windows,
    actions,
    totals: computeTotals({ profile, pm25: pm25Avg24h, windows, maskAdvised }),
  };
}
