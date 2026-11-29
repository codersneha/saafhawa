/**
 * Impact model constants and small formulas (indoor ratio, inhaled dose, percent cut). Each
 * constant names its source.
 */
import type { CommuteMode, OutdoorHabit, RoomSize } from "./types.js";

/**
 * Impact model constants. They are deliberately simple, mid-range literature values so every
 * number shown to a user can be traced to one formula. See docs/IMPACT_MODEL.md.
 */

/** Breathing rates in m³/h (US EPA Exposure Factors Handbook, adult mid-range values). */
export const BREATHING_M3_PER_HOUR = { resting: 0.5, seated: 0.6, walking: 1.4, vigorous: 2.4 };

/** In-transit PM2.5 relative to the city average (on-road microenvironment studies, mid-range). */
export const MODE_EXPOSURE_FACTOR: Record<CommuteMode, number> = {
  none: 0,
  car: 0.7,
  two_wheeler: 1.3,
  auto: 1.3,
  bus: 1.0,
  metro: 0.5,
  walk: 1.1,
  cycle: 1.1,
};

/** Breathing rate while commuting by each mode, m³/h. */
export const MODE_BREATHING: Record<CommuteMode, number> = {
  none: 0,
  car: BREATHING_M3_PER_HOUR.seated,
  two_wheeler: BREATHING_M3_PER_HOUR.seated,
  auto: BREATHING_M3_PER_HOUR.seated,
  bus: BREATHING_M3_PER_HOUR.seated,
  metro: BREATHING_M3_PER_HOUR.seated,
  walk: BREATHING_M3_PER_HOUR.walking,
  cycle: BREATHING_M3_PER_HOUR.vigorous,
};

/** Breathing rate during each outdoor activity, m³/h. */
export const HABIT_BREATHING: Record<OutdoorHabit, number> = {
  none: 0,
  walk: BREATHING_M3_PER_HOUR.walking,
  play: BREATHING_M3_PER_HOUR.vigorous,
  exercise: BREATHING_M3_PER_HOUR.vigorous,
};

/** Tailpipe and grid CO₂ per passenger-km in kg (Indian averages, single-occupant car). */
export const CO2_KG_PER_KM: Record<CommuteMode, number> = {
  none: 0,
  car: 0.17,
  two_wheeler: 0.05,
  auto: 0.08,
  bus: 0.03,
  metro: 0.02,
  walk: 0,
  cycle: 0,
};

/** Typical running cost or fare per passenger-km in rupees. */
export const RUPEES_PER_KM: Record<CommuteMode, number> = {
  none: 0,
  car: 8,
  two_wheeler: 3,
  auto: 15,
  bus: 2,
  metro: 3,
  walk: 0,
  cycle: 0,
};

/** Commute days used for monthly money savings. */
export const WORKDAYS_PER_MONTH = 22;
/** People sharing a carpool. */
export const CARPOOL_OCCUPANTS = 3;
/** Real-world PM2.5 reduction of a well-fitted N95 respirator (conservative). */
export const N95_REDUCTION = 0.7;
/** Side streets and park routes versus main roads for walkers and cyclists. */
export const QUIET_ROUTE_REDUCTION = 0.25;
/** Kitchen PM2.5 during cooking with a chimney or exhaust fan running and lids on pans. */
export const KITCHEN_VENTILATION_REDUCTION = 0.4;
/** Household PM2.5 exposure after moving from solid fuel or kerosene to LPG or electric cooking. */
export const CLEAN_COOKING_REDUCTION = 0.6;
/** Indoor PM2.5 during heating hours after replacing a coal or wood brazier with an electric heater. */
export const CLEAN_HEATING_REDUCTION = 0.5;

/** Single-zone indoor model parameters (per hour). */
export const INDOOR = {
  penetration: 0.8,
  airChangesClosed: 0.7,
  airChangesOpen: 3,
  deposition: 0.2,
  /** CADR assumed for a DIY box-fan filter or an entry-level purifier, m³/h. */
  defaultCadr: 250,
  /** Air changes per hour of filtration recommended for a smoggy room. */
  targetFiltrationAch: 5,
};

/** Approximate room volume for each size, m³. */
export const ROOM_VOLUME_M3: Record<RoomSize, number> = { small: 30, medium: 45, large: 70 };

/**
 * Steady-state indoor/outdoor PM2.5 ratio for one room:
 * C_in / C_out = P·a / (a + k + CADR/V).
 * @param airChanges - Outdoor air changes per hour (a).
 * @param cadr - Clean Air Delivery Rate in m³/h (0 when no purifier runs).
 * @param volume - Room volume in m³.
 */
export function indoorRatio(airChanges: number, cadr: number, volume: number): number {
  const filtration = volume > 0 ? cadr / volume : 0;
  return (INDOOR.penetration * airChanges) / (airChanges + INDOOR.deposition + filtration);
}

/** One stretch of the day spent breathing air of one concentration. */
export interface Exposure {
  /** Outdoor PM2.5, µg/m³. */
  concentration: number;
  /** Breathing rate, m³/h. */
  breathing: number;
  hours: number;
  /** Share of the outdoor concentration actually breathed (indoors, in a vehicle, masked). */
  factor: number;
}

/** Inhaled PM2.5 dose in µg: concentration × breathing rate × hours × microenvironment factor. */
export function inhaledDose({ concentration, breathing, hours, factor }: Exposure): number {
  return concentration * breathing * hours * factor;
}

/** Relative reduction between two values as a whole percentage, never negative. */
export function percentCut(before: number, after: number): number {
  if (before <= 0) return 0;
  return Math.max(0, Math.round((1 - after / before) * 100));
}

/** Rounds to one decimal place. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
