/**
 * Air data: the hourly readings a provider returns, India's CPCB AQI computed from them, and the
 * forecast summaries the plan is built around.
 */
import type { PreferredSlot } from "./household.js";

/** One hour of modelled air and weather data. Concentrations in µg/m³. */
export interface HourPoint {
  time: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  so2: number | null;
  co: number | null;
  usAqi: number | null;
  windKmh: number | null;
  boundaryLayerM: number | null;
}

/** Live and forecast air data for one place, as returned by a data provider. */
export interface AirReading {
  source: { name: string; url: string; kind: "modelled" | "station" };
  observedAt: string;
  timezone: string;
  current: Omit<HourPoint, "time" | "windKmh" | "boundaryLayerM">;
  /** Chronological hourly series covering roughly the past 24 h and the next 24 h. */
  hourly: HourPoint[];
}

/** CPCB National AQI categories, cleanest first. */
export const CPCB_CATEGORIES = [
  "Good",
  "Satisfactory",
  "Moderate",
  "Poor",
  "Very Poor",
  "Severe",
] as const;

/** One of {@link CPCB_CATEGORIES}. */
export type CpcbCategory = (typeof CPCB_CATEGORIES)[number];

/** Pollutants that have a CPCB sub-index. */
export const POLLUTANTS = ["pm25", "pm10", "no2", "o3", "so2", "co"] as const;

/** One of {@link POLLUTANTS}. */
export type Pollutant = (typeof POLLUTANTS)[number];

/** Indian National AQI with the sub-index of each pollutant. */
export interface CpcbAqi {
  aqi: number;
  category: CpcbCategory;
  dominant: Pollutant;
  subIndices: Partial<Record<Pollutant, number>>;
}

/** Average forecast PM2.5 for a part of the day. */
export interface SlotSummary {
  slot: PreferredSlot;
  avgPm25: number;
  category: CpcbCategory;
}

/** Forecast summary for the next 24 hours. */
export interface Windows {
  slots: SlotSummary[];
  bestHour: { time: string; pm25: number };
  worstHour: { time: string; pm25: number };
}

/** How strongly smog is trapped near the ground. */
export interface SmogTrap {
  level: "low" | "moderate" | "high";
  /** Mean ventilation index (boundary-layer height × wind speed) in m²/s over the next 12 h. */
  ventilationIndex: number;
}
