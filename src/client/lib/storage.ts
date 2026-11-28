import type { Place, Profile } from "../../shared/types";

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

/** Reads the saved profile from this browser only. Storage can be blocked, so failures are ignored. */
export function loadSaved(): Saved {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { profile: DEFAULT_PROFILE, place: null };
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return { profile: { ...DEFAULT_PROFILE, ...parsed.profile }, place: parsed.place ?? null };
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
