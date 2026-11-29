/**
 * Reads the hourly forecast: cleanest and dirtiest windows per part of the day, and the smog-trap
 * (inversion) indicator.
 */
import { categoryOf, subIndex } from "./cpcb.js";
import {
  DAY_SLOTS,
  type HourPoint,
  type PreferredSlot,
  type SlotSummary,
  type SmogTrap,
  type Windows,
} from "./types.js";

/** Local hours (inclusive) that make up each part of the day. */
export const SLOT_HOURS: Record<PreferredSlot, readonly [number, number]> = {
  morning: [6, 10],
  afternoon: [11, 16],
  evening: [17, 21],
};

const HOUR_MS = 3_600_000;
const LOOKAHEAD_HOURS = 24;
const SMOG_LOOKAHEAD_HOURS = 12;
/** Ventilation index thresholds in m²/s; below ~6000 dispersion is commonly treated as poor. */
const VENTILATION_HIGH_RISK = 2000;
const VENTILATION_MODERATE_RISK = 6000;

/** Local hour of day from an ISO-like local timestamp such as `2026-11-28T07:00`. */
export function hourOf(time: string): number {
  return Number(time.slice(11, 13));
}

/** Points from the current hour up to `hours` ahead that carry a PM2.5 value. */
export function upcoming(hourly: HourPoint[], nowIso: string, hours: number): HourPoint[] {
  const start = Math.floor(Date.parse(nowIso) / HOUR_MS) * HOUR_MS;
  const end = start + hours * HOUR_MS;
  return hourly.filter((point) => {
    const t = Date.parse(point.time);
    return t >= start && t < end;
  });
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function pm25Points(points: HourPoint[]): { time: string; pm25: number }[] {
  return points.flatMap((p) => (p.pm25 === null ? [] : [{ time: p.time, pm25: p.pm25 }]));
}

/**
 * Summarises the next 24 hours into morning, afternoon and evening windows and finds the
 * cleanest and dirtiest daytime hour. Returns null when the forecast has no daytime data.
 */
export function analyseWindows(hourly: HourPoint[], nowIso: string): Windows | null {
  const daytime = pm25Points(upcoming(hourly, nowIso, LOOKAHEAD_HOURS)).filter((p) => {
    const hour = hourOf(p.time);
    return hour >= SLOT_HOURS.morning[0] && hour <= SLOT_HOURS.evening[1];
  });
  const first = daytime[0];
  if (!first) return null;

  const slots: SlotSummary[] = [];
  for (const slot of DAY_SLOTS) {
    const [from, to] = SLOT_HOURS[slot];
    const values = daytime.filter((p) => hourOf(p.time) >= from && hourOf(p.time) <= to);
    if (values.length === 0) continue;
    const avgPm25 = Math.round(mean(values.map((p) => p.pm25)));
    slots.push({ slot, avgPm25, category: categoryOf(subIndex("pm25", avgPm25)) });
  }
  const bestHour = daytime.reduce((best, p) => (p.pm25 < best.pm25 ? p : best), first);
  const worstHour = daytime.reduce((worst, p) => (p.pm25 > worst.pm25 ? p : worst), first);
  return {
    slots,
    bestHour: { time: bestHour.time, pm25: Math.round(bestHour.pm25) },
    worstHour: { time: worstHour.time, pm25: Math.round(worstHour.pm25) },
  };
}

/**
 * Estimates how strongly winter smog is trapped near the ground over the next 12 hours,
 * using the ventilation index (boundary-layer height in m × wind speed in m/s).
 * Low wind under a shallow mixing layer (a temperature inversion) keeps smoke at breathing level.
 */
export function assessSmogTrap(hourly: HourPoint[], nowIso: string): SmogTrap | null {
  const indices = upcoming(hourly, nowIso, SMOG_LOOKAHEAD_HOURS).flatMap((p) =>
    p.boundaryLayerM === null || p.windKmh === null ? [] : [p.boundaryLayerM * (p.windKmh / 3.6)],
  );
  if (indices.length === 0) return null;
  const ventilationIndex = Math.round(mean(indices));
  let level: SmogTrap["level"] = "low";
  if (ventilationIndex < VENTILATION_HIGH_RISK) level = "high";
  else if (ventilationIndex < VENTILATION_MODERATE_RISK) level = "moderate";
  return { level, ventilationIndex };
}

/** Formats `2026-11-28T07:00` as `7 AM`. */
export function formatHour(time: string): string {
  const hour = hourOf(time);
  const suffix = hour < 12 ? "AM" : "PM";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve} ${suffix}`;
}

/** `7 AM` on the same day as `reference`, otherwise `7 AM tomorrow`. */
export function formatWhen(time: string, reference: string): string {
  return time.slice(0, 10) === reference.slice(0, 10)
    ? formatHour(time)
    : `${formatHour(time)} tomorrow`;
}
