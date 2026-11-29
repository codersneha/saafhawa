/**
 * CPCB health advisory for the current category, made stricter when a sensitive person lives in
 * the household.
 */
import { categoryLevel } from "./cpcb.js";
import type { Advisory, CpcbCategory, Profile } from "./types.js";

/** Health statements paraphrased from CPCB's NAQI table, one per category. */
const HEALTH: Record<CpcbCategory, string> = {
  Good: "Minimal health impact.",
  Satisfactory: "May cause minor breathing discomfort for sensitive people.",
  Moderate:
    "May cause breathing discomfort for people with asthma or lung disease, and discomfort for people with heart disease, children and older adults.",
  Poor: "May cause breathing discomfort for most people on prolonged exposure.",
  "Very Poor":
    "May cause respiratory illness on prolonged exposure; effects are stronger in people with lung and heart disease.",
  Severe:
    "Affects healthy people and seriously affects those with existing disease, even during light activity.",
};

/** Guidance per group, indexed by category level 0 (Good) to 5 (Severe). */
const GUIDANCE = {
  children: [
    "Outdoor play is fine.",
    "Outdoor play is fine; watch for coughing.",
    "Keep play short and away from busy roads.",
    "Move play indoors; short outings only, away from traffic.",
    "Keep children indoors with clean air; no outdoor sport.",
    "Keep children indoors; ask the school about indoor assembly and sport.",
  ],
  seniors: [
    "Normal activity.",
    "Normal activity; carry any inhaler.",
    "Prefer the cleanest hours for walks.",
    "Walk indoors or at the cleanest hour, with an N95 mask.",
    "Stay indoors in the cleanest room; postpone non-essential trips.",
    "Stay indoors; keep medicines and a purifier running.",
  ],
  sensitive: [
    "Normal activity.",
    "Keep reliever medication handy.",
    "Reduce long or heavy outdoor exertion.",
    "Avoid outdoor exertion; wear an N95 when outside.",
    "Avoid going out; follow your doctor's action plan if symptoms start.",
    "Stay indoors with filtered air; follow your doctor's action plan.",
  ],
  adults: [
    "Normal activity.",
    "Normal activity.",
    "Shift exercise to the cleanest hours.",
    "Exercise indoors; wear an N95 on the commute.",
    "Avoid outdoor exercise; N95 for any time outside.",
    "Avoid outdoor exertion entirely; N95 for essential trips.",
  ],
} as const;

/**
 * Builds the health advisory for the household, listing only the groups that live in it.
 * @param category - Current CPCB category.
 * @param profile - Household profile.
 */
export function buildAdvisory(category: CpcbCategory, profile: Profile): Advisory {
  const level = categoryLevel(category);
  const groups: Advisory["groups"] = [];
  const add = (group: string, list: readonly string[]): void => {
    groups.push({ group, guidance: list[level] ?? list[list.length - 1] ?? "" });
  };
  if (profile.children > 0) add("Children", GUIDANCE.children);
  if (profile.seniors > 0) add("Older adults", GUIDANCE.seniors);
  if (profile.conditions.length > 0) add("Asthma, heart or pregnancy", GUIDANCE.sensitive);
  if (profile.adults > 0) add("Healthy adults", GUIDANCE.adults);
  return { health: HEALTH[category], groups };
}

/** True when the household includes someone more vulnerable to smog. */
export function hasSensitiveMember(profile: Profile): boolean {
  return profile.children > 0 || profile.seniors > 0 || profile.conditions.length > 0;
}
