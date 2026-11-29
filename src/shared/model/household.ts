/**
 * What a household tells us about itself, and the place it lives. Each allowed-value list is used
 * both for the TypeScript type and for runtime validation, so the two cannot disagree.
 */

/** How the household's main commuter travels. */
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

/** Main cooking fuel. Biomass and kerosene are the indoor-smoke risks. */
export const COOKING_FUELS = ["lpg", "png", "electric", "biomass", "kerosene"] as const;

/** Winter heating. Coal and wood add to both indoor and neighbourhood smoke. */
export const HEATING_TYPES = ["none", "electric", "coal_wood"] as const;

/** Size of the room a purifier would clean. */
export const ROOM_SIZES = ["small", "medium", "large"] as const;

/** The household's usual outdoor activity. */
export const OUTDOOR_HABITS = ["none", "walk", "play", "exercise"] as const;

/** Parts of the day the plan is organised around. */
export const DAY_SLOTS = ["morning", "afternoon", "evening"] as const;

/** Conditions that make someone more sensitive to smog. */
export const HEALTH_CONDITIONS = ["asthma", "heart", "pregnant"] as const;

/** Languages the plan and chat can be written in. */
export const LANGUAGES = ["en", "hi"] as const;

/** One of {@link COMMUTE_MODES}. */
export type CommuteMode = (typeof COMMUTE_MODES)[number];
/** One of {@link COOKING_FUELS}. */
export type CookingFuel = (typeof COOKING_FUELS)[number];
/** One of {@link HEATING_TYPES}. */
export type Heating = (typeof HEATING_TYPES)[number];
/** One of {@link ROOM_SIZES}. */
export type RoomSize = (typeof ROOM_SIZES)[number];
/** One of {@link OUTDOOR_HABITS}. */
export type OutdoorHabit = (typeof OUTDOOR_HABITS)[number];
/** One of {@link DAY_SLOTS}. */
export type PreferredSlot = (typeof DAY_SLOTS)[number];
/** One of {@link HEALTH_CONDITIONS}. */
export type HealthCondition = (typeof HEALTH_CONDITIONS)[number];
/** One of {@link LANGUAGES}. */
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

/** Upper bounds for the household's numeric answers, used by both the form and the API schema. */
export const PROFILE_LIMITS = {
  /** People in any one age group. */
  people: 12,
  /** One-way commute distance, km. */
  km: 200,
  /** One-way commute time or daily outdoor time, minutes. */
  minutes: 240,
  /** Purifier clean air delivery rate, m³/h. */
  cadr: 2000,
} as const;
