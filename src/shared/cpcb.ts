/**
 * India's CPCB National AQI: pollutant breakpoints, sub-indices, averaging windows and the
 * overall index.
 */
import { CPCB_CATEGORIES } from "./types.js";
import {
  POLLUTANTS,
  type CpcbAqi,
  type CpcbCategory,
  type HourPoint,
  type Pollutant,
} from "./types.js";

/** CO arrives in µg/m³ but CPCB breakpoints use mg/m³. */
const UG_PER_MG = 1000;
const HOUR_MS = 3_600_000;

/**
 * India's National Air Quality Index (CPCB NAQI).
 * Breakpoints from CPCB's NAQI table: 24-hour averages for PM2.5, PM10, NO₂ and SO₂,
 * 8-hour averages for O₃ and CO. Concentrations in µg/m³ except CO in mg/m³.
 * Each entry is the upper concentration of a band; bands are continuous so there are no gaps.
 */
const BAND_AQI = [50, 100, 200, 300, 400, 500] as const;

const CPCB_UPPER_BOUNDS: Record<Pollutant, readonly number[]> = {
  pm25: [30, 60, 90, 120, 250, 500],
  pm10: [50, 100, 250, 350, 430, 600],
  no2: [40, 80, 180, 280, 400, 800],
  o3: [50, 100, 168, 208, 748, 1000],
  so2: [40, 80, 380, 800, 1600, 2400],
  co: [1, 2, 10, 17, 34, 50],
};

/** Averaging window in hours that CPCB uses for each pollutant. */
const AVERAGING_HOURS: Record<Pollutant, number> = {
  pm25: 24,
  pm10: 24,
  no2: 24,
  so2: 24,
  o3: 8,
  co: 8,
};

/**
 * Linear sub-index interpolation within the band that contains the concentration.
 * @param pollutant - Pollutant key.
 * @param concentration - Averaged concentration (CO in mg/m³, others in µg/m³).
 * @returns Sub-index between 0 and 500.
 */
export function subIndex(pollutant: Pollutant, concentration: number): number {
  const bounds = CPCB_UPPER_BOUNDS[pollutant];
  const c = Math.max(0, concentration);
  let lowC = 0;
  let lowI = 0;
  for (let band = 0; band < bounds.length; band += 1) {
    const highC = bounds[band] ?? 0;
    const highI = BAND_AQI[band] ?? 500;
    if (c <= highC) return Math.round(lowI + ((c - lowC) * (highI - lowI)) / (highC - lowC));
    lowC = highC;
    lowI = highI;
  }
  return 500;
}

/**
 * Maps an AQI value to its CPCB category.
 * @param aqi - AQI value from 0 to 500.
 */
export function categoryOf(aqi: number): CpcbCategory {
  const index = BAND_AQI.findIndex((upper) => aqi <= upper);
  return CPCB_CATEGORIES[index === -1 ? CPCB_CATEGORIES.length - 1 : index] ?? "Severe";
}

/** Position of a category on the scale, 0 (Good) to 5 (Severe). */
export function categoryLevel(category: CpcbCategory): number {
  return CPCB_CATEGORIES.indexOf(category);
}

/**
 * Mean of a pollutant over the `hours` up to and including the local time `until`.
 * Returns null when fewer than half of the expected hours have data.
 */
export function trailingMean(
  hourly: HourPoint[],
  pollutant: Pollutant,
  window: { hours: number; until: string },
): number | null {
  const { hours, until } = window;
  const end = Date.parse(until);
  const start = end - hours * HOUR_MS;
  const values = hourly
    .filter((point) => {
      const t = Date.parse(point.time);
      return t > start && t <= end;
    })
    .map((point) => point[pollutant])
    .filter((value): value is number => value !== null);
  if (values.length < hours / 2) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Computes the CPCB AQI as the highest sub-index across available pollutants.
 * CO arrives in µg/m³ from the data source and is converted to mg/m³ here.
 * @param hourly - Hourly series that includes at least the past 24 h.
 * @param current - Latest values, used when a pollutant lacks enough history.
 * @param nowIso - Local timestamp of the latest observation.
 */
export function computeCpcbAqi(
  hourly: HourPoint[],
  current: Partial<Record<Pollutant, number | null>>,
  nowIso: string,
): CpcbAqi {
  const entries = POLLUTANTS.flatMap((pollutant): [Pollutant, number][] => {
    const mean = trailingMean(hourly, pollutant, {
      hours: AVERAGING_HOURS[pollutant],
      until: nowIso,
    });
    const value = mean ?? current[pollutant] ?? null;
    if (value === null) return [];
    const concentration = pollutant === "co" ? value / UG_PER_MG : value;
    return [[pollutant, subIndex(pollutant, concentration)]];
  });
  const [dominant, aqi] = entries.reduce<[Pollutant, number]>(
    (best, entry) => (entry[1] > best[1] ? entry : best),
    ["pm25", 0],
  );
  const subIndices: Partial<Record<Pollutant, number>> = Object.fromEntries(entries);
  return { aqi, category: categoryOf(aqi), dominant, subIndices };
}
