/**
 * The plan: actions with computed impacts, the facts the language model may cite, the text written
 * around them, and the API reply that carries both.
 */
import type { AirReading, CpcbAqi, SmogTrap, Windows } from "./air.js";
import type { Language, Place, PreferredSlot } from "./household.js";

/** The three kinds of action: daily routine, indoor air, and sustainable swaps. */
export type Pillar = "routine" | "indoor" | "alternative";

/** The computed effect of one action. */
export interface Impact {
  metric: "exposure" | "co2" | "money";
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
