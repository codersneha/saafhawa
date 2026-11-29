/**
 * Shared domain types used by the server engine and the React client.
 * Everything numeric in the UI comes from these structures, never from the language model.
 */

/** Stable codes returned with every API error, so clients can react without parsing messages. */
export const ERROR_CODES = [
  "invalid_input",
  "malformed_json",
  "payload_too_large",
  "unsupported_media_type",
  "cross_site",
  "rate_limited",
  "not_found",
  "upstream_unavailable",
  "insufficient_data",
  "internal",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** Allowed values, shared by the TypeScript types and the server's runtime validation. */
export const COMMUTE_MODES = [
  "none",
  "car",
  "two_wheeler",
  "auto",
  "bus",
  "metro",
  "walk",
  "cycle",
] as const;
export const COOKING_FUELS = ["lpg", "png", "electric", "biomass", "kerosene"] as const;
export const HEATING_TYPES = ["none", "electric", "coal_wood"] as const;
export const ROOM_SIZES = ["small", "medium", "large"] as const;
export const OUTDOOR_HABITS = ["none", "walk", "play", "exercise"] as const;
export const DAY_SLOTS = ["morning", "afternoon", "evening"] as const;
export const HEALTH_CONDITIONS = ["asthma", "heart", "pregnant"] as const;
export const LANGUAGES = ["en", "hi"] as const;
export const CPCB_CATEGORIES = [
  "Good",
  "Satisfactory",
  "Moderate",
  "Poor",
  "Very Poor",
  "Severe",
] as const;

export type CommuteMode = (typeof COMMUTE_MODES)[number];
export type CookingFuel = (typeof COOKING_FUELS)[number];
export type Heating = (typeof HEATING_TYPES)[number];
export type RoomSize = (typeof ROOM_SIZES)[number];
export type OutdoorHabit = (typeof OUTDOOR_HABITS)[number];
export type PreferredSlot = (typeof DAY_SLOTS)[number];
export type HealthCondition = (typeof HEALTH_CONDITIONS)[number];
export type Language = (typeof LANGUAGES)[number];

/** What the household tells us about itself. Stored only in the user's browser. */
export interface Profile {
  adults: number;
  children: number;
  seniors: number;
  conditions: HealthCondition[];
  commuteMode: CommuteMode;
  /** One-way commute distance in kilometres. */
  commuteKm: number;
  /** One-way commute duration in minutes. */
  commuteMinutes: number;
  outdoorHabit: OutdoorHabit;
  outdoorMinutes: number;
  preferredSlot: PreferredSlot;
  cookingFuel: CookingFuel;
  heating: Heating;
  hasPurifier: boolean;
  /** Clean Air Delivery Rate of the purifier in m³/h, if known. */
  purifierCadr: number;
  roomSize: RoomSize;
  language: Language;
}

/** A location in India chosen by search or device location. */
export interface Place {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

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

export type CpcbCategory = (typeof CPCB_CATEGORIES)[number];
export const POLLUTANTS = ["pm25", "pm10", "no2", "o3", "so2", "co"] as const;
export type Pollutant = (typeof POLLUTANTS)[number];

/** Indian National AQI with the sub-index of each pollutant. */
export interface CpcbAqi {
  aqi: number;
  category: CpcbCategory;
  dominant: Pollutant;
  subIndices: Partial<Record<Pollutant, number>>;
}

export type Pillar = "routine" | "indoor" | "alternative";
type ImpactMetric = "exposure" | "co2" | "money";

/** The computed effect of one action. */
export interface Impact {
  metric: ImpactMetric;
  /** Rounded number shown to the user. */
  value: number;
  unit: "%" | "kg CO₂/day" | "₹/month";
  /** Short sentence that contains `value`. */
  text: string;
  /** "How this is worked out": the formula and inputs behind `value`, shown under each action. */
  basis: string;
}

/** One recommended action in one of the three pillars. */
export interface Action {
  id: string;
  pillar: Pillar;
  title: string;
  /** Deterministic explanation of why this helps. Gemini may replace it with a personalised one. */
  why: string;
  impact: Impact;
  cost: "free" | "low" | "invest";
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

/** CPCB health statement plus guidance for each group in the household. */
export interface Advisory {
  health: string;
  groups: { group: string; guidance: string }[];
}

/** Daily totals if the household follows the plan. */
export interface Totals {
  exposureCutPct: number;
  co2KgPerDay: number;
  rupeesPerMonth: number;
}

/** Every fact the engine computed. This is the only data the language model is allowed to cite. */
export interface PlanFacts {
  place: Place;
  air: {
    cpcb: CpcbAqi;
    usAqi: number | null;
    pm25Now: number;
    pm25Avg24h: number;
    whoMultiple: number;
    /** Cigarettes a day that breathing this air for 24 hours is roughly equivalent to. */
    cigarettes: number;
    observedAt: string;
    source: AirReading["source"];
  };
  advisory: Advisory;
  smogTrap: SmogTrap | null;
  windows: Windows;
  actions: Action[];
  totals: Totals;
}

/** Text written by Gemini (or the fallback) around the computed facts. */
export interface Narrative {
  briefing: string;
  dayPlan: Record<PreferredSlot, string>;
  /** Personalised "why" keyed by action id. */
  why: Record<string, string>;
  communityNotice: string;
}

/** Body returned by `POST /api/plan`. */
export interface PlanResponse {
  facts: PlanFacts;
  narrative: Narrative;
  hourly: { time: string; pm25: number | null }[];
  /** `language` is the language the narrative text is actually written in. */
  ai: { mode: "gemini" | "fallback"; model: string | null; language: Language };
}

/** One turn of the follow-up chat. */
export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}
