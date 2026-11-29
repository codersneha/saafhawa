/**
 * The engine entry point: turns a reading, a forecast and a household into the computed facts
 * every other layer uses.
 */
import { buildActions } from "./actions/registry.js";
import { carSwapSavings } from "./actions/commute.js";
import { buildAdvisory } from "./advisory.js";
import { categoryLevel, computeCpcbAqi, trailingMean } from "./cpcb.js";
import { analyseWindows, assessSmogTrap } from "./forecast.js";
import { dailyDose, type DoseContext } from "./dose.js";
import { percentCut, round1 } from "./impact.js";
import type { AirReading, Place, PlanFacts, Profile, Totals } from "./types.js";

/** WHO 2021 24-hour PM2.5 guideline in µg/m³. */
const WHO_PM25_24H = 15;
/** µg/m³ of PM2.5 breathed for a day that roughly equals one cigarette (Berkeley Earth, 2015). */
const PM25_PER_CIGARETTE = 22;
const HOURS_PER_DAY = 24;

/** Thrown when the forecast has no usable PM2.5, so no honest plan can be built. */
export class InsufficientDataError extends Error {
  constructor() {
    super("The air-quality forecast for this place has no usable PM2.5 data right now.");
    this.name = "InsufficientDataError";
  }
}

/**
 * Totals if the household follows today's plan: exposure cut from the dose model, CO₂ and
 * money from the commute swap. Purchases (cleaner stoves, heaters) are not counted.
 */
function computeTotals(context: DoseContext): Totals {
  const { profile } = context;
  const before = dailyDose(context, false);
  const after = dailyDose(context, true);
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
    trailingMean(reading.hourly, "pm25", { hours: HOURS_PER_DAY, until: reading.observedAt }) ??
      pm25Now,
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
