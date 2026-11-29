/**
 * Shared test data: places, households and synthetic hourly readings.
 */
import type { AirReading, HourPoint, Place, Profile } from "../src/shared/types";

/** The fixed "current" hour every fixture is built around, in local time. */
export const NOW = "2026-11-28T08:00";

/** New Delhi, the default test place. */
export const DELHI: Place = {
  name: "New Delhi",
  region: "Delhi",
  latitude: 28.61,
  longitude: 77.21,
};

/** PM2.5 that peaks at night and early morning and dips mid-afternoon, like a winter smog day. */
function smogPm25(hour: number): number {
  return Math.round(180 - 80 * Math.sin(((hour - 9) / 24) * 2 * Math.PI));
}

/** 48 hourly points from 24 h before NOW, with optional overrides per point. */
export function buildHourly(
  pm25For: (hour: number) => number | null = smogPm25,
  extra: Partial<HourPoint> = {},
): HourPoint[] {
  const start = Date.parse("2026-11-27T09:00Z");
  return Array.from({ length: 48 }, (_, i) => {
    const time = new Date(start + i * 3_600_000).toISOString().slice(0, 16);
    const hour = Number(time.slice(11, 13));
    return {
      time,
      pm25: pm25For(hour),
      pm10: 250,
      no2: 60,
      o3: 40,
      so2: 15,
      co: 1500,
      usAqi: 230,
      windKmh: 3,
      boundaryLayerM: 200,
      ...extra,
    };
  });
}

/** A modelled reading for the fixed hour, with the given hourly series. */
export function buildReading(hourly: HourPoint[] = buildHourly()): AirReading {
  return {
    source: {
      name: "Open-Meteo Air Quality (CAMS)",
      url: "https://open-meteo.com",
      kind: "modelled",
    },
    observedAt: NOW,
    timezone: "Asia/Kolkata",
    current: { pm25: 190, pm10: 250, no2: 60, o3: 40, so2: 15, co: 1500, usAqi: 240 },
    hourly,
  };
}

/** Two adults and two children, car commute, LPG, no purifier. */
export const FAMILY: Profile = {
  adults: 2,
  children: 2,
  seniors: 0,
  conditions: [],
  commuteMode: "car",
  commuteKm: 15,
  commuteMinutes: 45,
  outdoorHabit: "play",
  outdoorMinutes: 60,
  preferredSlot: "morning",
  cookingFuel: "lpg",
  heating: "none",
  hasPurifier: false,
  purifierCadr: 0,
  roomSize: "medium",
  language: "en",
};

/** A senior with asthma who commutes by metro: exercises the sensitive-member rules. */
export const SENIOR_METRO: Profile = {
  ...FAMILY,
  adults: 0,
  children: 0,
  seniors: 1,
  conditions: ["asthma"],
  commuteMode: "metro",
  commuteKm: 8,
  outdoorHabit: "walk",
  preferredSlot: "evening",
  hasPurifier: true,
  purifierCadr: 300,
  roomSize: "small",
};
