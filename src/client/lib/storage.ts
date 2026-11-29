import { isRecord } from "../../shared/records";
import {
  COMMUTE_MODES,
  COOKING_FUELS,
  DAY_SLOTS,
  HEALTH_CONDITIONS,
  HEATING_TYPES,
  LANGUAGES,
  OUTDOOR_HABITS,
  ROOM_SIZES,
  type Place,
  type Profile,
} from "../../shared/types";

const KEY = "saafhawa:v1";

export const DEFAULT_PROFILE: Profile = {
  adults: 2,
  children: 1,
  seniors: 0,
  conditions: [],
  commuteMode: "car",
  commuteKm: 12,
  commuteMinutes: 40,
  outdoorHabit: "walk",
  outdoorMinutes: 30,
  preferredSlot: "morning",
  cookingFuel: "lpg",
  heating: "none",
  hasPurifier: false,
  purifierCadr: 0,
  roomSize: "medium",
  language: "en",
};

interface Saved {
  profile: Profile;
  place: Place | null;
}

/** Allowed values for each choice field, so stale or edited storage can't produce an invalid plan. */
const CHOICES: Partial<Record<keyof Profile, readonly string[]>> = {
  commuteMode: COMMUTE_MODES,
  cookingFuel: COOKING_FUELS,
  preferredSlot: DAY_SLOTS,
  heating: HEATING_TYPES,
  language: LANGUAGES,
  outdoorHabit: OUTDOOR_HABITS,
  roomSize: ROOM_SIZES,
};

function isValidField(key: keyof Profile, value: unknown): boolean {
  if (key === "conditions") {
    return Array.isArray(value) && value.every((c) => HEALTH_CONDITIONS.some((h) => h === c));
  }
  if (typeof value !== typeof DEFAULT_PROFILE[key]) return false;
  const allowed = CHOICES[key];
  return !allowed || allowed.some((choice) => choice === value);
}

/** Rebuilds a profile from stored data, keeping only fields that are still valid. */
export function restoreProfile(value: unknown): Profile {
  if (!isRecord(value)) return DEFAULT_PROFILE;
  const valid = Object.entries(value).filter(
    ([key, field]) => key in DEFAULT_PROFILE && isValidField(key as keyof Profile, field),
  );
  return { ...DEFAULT_PROFILE, ...Object.fromEntries(valid) };
}

/** A stored place, or null unless it has a name, a region and numeric coordinates. */
export function restorePlace(value: unknown): Place | null {
  if (!isRecord(value)) return null;
  const { name, region, latitude, longitude } = value;
  return typeof name === "string" &&
    typeof region === "string" &&
    typeof latitude === "number" &&
    typeof longitude === "number"
    ? { name, region, latitude, longitude }
    : null;
}

/** Reads the saved profile from this browser only. Storage can be blocked, so failures are ignored. */
export function loadSaved(): Saved {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (!isRecord(parsed)) return { profile: DEFAULT_PROFILE, place: null };
    return { profile: restoreProfile(parsed.profile), place: restorePlace(parsed.place) };
  } catch {
    return { profile: DEFAULT_PROFILE, place: null };
  }
}

/** Saves the profile and place in this browser; ignores blocked storage. */
export function save(data: Saved): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private mode or blocked storage: the app still works, it just won't remember.
  }
}
