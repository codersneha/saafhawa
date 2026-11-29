/**
 * Display labels for enum values and category colours, kept apart from components so wording
 * changes in one place.
 */
import type {
  CpcbCategory,
  CookingFuel,
  CommuteMode,
  HealthCondition,
  Heating,
  Language,
  OutdoorHabit,
  Pillar,
  PreferredSlot,
  RoomSize,
} from "../../shared/types";

/** Form labels for each commute mode. */
export const COMMUTE_LABELS: Record<CommuteMode, string> = {
  none: "No regular commute",
  car: "Car",
  two_wheeler: "Two-wheeler",
  auto: "Auto-rickshaw",
  bus: "Bus",
  metro: "Metro",
  walk: "Walk",
  cycle: "Cycle",
};

/** Form labels for each outdoor habit. */
export const HABIT_LABELS: Record<OutdoorHabit, string> = {
  none: "None",
  walk: "Walk",
  play: "Children's play",
  exercise: "Run or sport",
};

/** Form labels for each cooking fuel. */
export const FUEL_LABELS: Record<CookingFuel, string> = {
  lpg: "LPG cylinder",
  png: "Piped gas (PNG)",
  electric: "Induction / electric",
  biomass: "Wood, dung or crop waste",
  kerosene: "Kerosene",
};

/** Form labels for each heating type. */
export const HEATING_LABELS: Record<Heating, string> = {
  none: "No heating",
  electric: "Electric heater",
  coal_wood: "Coal or wood (angithi)",
};

/** Form labels for each health condition. */
export const CONDITION_LABELS: Record<HealthCondition, string> = {
  asthma: "Asthma or lung condition",
  heart: "Heart condition",
  pregnant: "Pregnancy",
};

/** Form labels for each part of the day. */
export const SLOT_LABELS: Record<PreferredSlot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

/** Form labels for each bedroom size, with the floor area each size assumes. */
export const ROOM_LABELS: Record<RoomSize, string> = {
  small: "Small (about 10 m²)",
  medium: "Medium (about 15 m²)",
  large: "Large (about 25 m²)",
};

/** Each advice language written in its own script. */
export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  hi: "हिन्दी (Hindi)",
};

/** Heading and one-line intro for each action pillar. */
export const PILLAR_LABELS: Record<Pillar, { title: string; intro: string }> = {
  routine: { title: "Low-emission daily routine", intro: "When and how to be outside today." },
  indoor: { title: "Indoor air quality hacks", intro: "Make one room a clean-air refuge." },
  alternative: { title: "Sustainable alternatives", intro: "Swaps that cut smog for everyone." },
};

/** Visual style per category. Colour is never the only signal: each has a word and a symbol. */
export const CATEGORY_STYLE: Record<CpcbCategory, { tone: string; symbol: string }> = {
  Good: { tone: "good", symbol: "●" },
  Satisfactory: { tone: "satisfactory", symbol: "◆" },
  Moderate: { tone: "moderate", symbol: "▲" },
  Poor: { tone: "poor", symbol: "■" },
  "Very Poor": { tone: "very-poor", symbol: "✖" },
  Severe: { tone: "severe", symbol: "⬢" },
};
