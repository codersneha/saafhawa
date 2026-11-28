import type {
  CpcbCategory,
  CookingFuel,
  CommuteMode,
  Heating,
  OutdoorHabit,
  Pillar,
} from "../../shared/types";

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

export const HABIT_LABELS: Record<OutdoorHabit, string> = {
  none: "None",
  walk: "Walk",
  play: "Children's play",
  exercise: "Run or sport",
};

export const FUEL_LABELS: Record<CookingFuel, string> = {
  lpg: "LPG cylinder",
  png: "Piped gas (PNG)",
  electric: "Induction / electric",
  biomass: "Wood, dung or crop waste",
  kerosene: "Kerosene",
};

export const HEATING_LABELS: Record<Heating, string> = {
  none: "No heating",
  electric: "Electric heater",
  coal_wood: "Coal or wood (angithi)",
};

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
