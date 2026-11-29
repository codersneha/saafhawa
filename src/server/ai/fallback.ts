/**
 * Deterministic text used when Gemini is unavailable or its reply fails a check. Built only from
 * engine-computed facts.
 */
import { categoryLevel } from "../../shared/cpcb.js";
import { formatWhen, hourOf, SLOT_HOURS } from "../../shared/forecast.js";
import type {
  Narrative,
  PlanFacts,
  PreferredSlot,
  Profile,
  SlotSummary,
} from "../../shared/types.js";

const POOR_LEVEL = 3;
const OUTSIDE_WINDOW = "Outside the forecast window; check again later today.";

function slotAdvice(summary: SlotSummary, facts: PlanFacts, profile: Profile): string {
  const best = facts.windows.bestHour;
  const worst = facts.windows.worstHour;
  const inSlot = (time: string): boolean => {
    const [from, to] = SLOT_HOURS[summary.slot];
    return hourOf(time) >= from && hourOf(time) <= to;
  };
  const head = `PM2.5 around ${summary.avgPm25} µg/m³ (${summary.category}).`;
  if (inSlot(best.time)) {
    const who = profile.children > 0 ? "short outdoor play, errands" : "a walk, errands";
    return `${head} Cleanest part of the day near ${formatWhen(best.time, facts.air.observedAt)}: good for ${who} and airing out the home.`;
  }
  if (inSlot(worst.time) || categoryLevel(summary.category) >= POOR_LEVEL) {
    return `${head} Keep windows shut, run any purifier and avoid outdoor exercise; wear an N95 if you must go out.`;
  }
  return `${head} Fine for necessary trips; keep exertion light and windows mostly shut.`;
}

/**
 * Deterministic narrative used when Gemini is unavailable, and field by field when a Gemini
 * field fails validation or grounding. Built only from engine facts, so it is always accurate.
 */
export function fallbackNarrative(facts: PlanFacts, profile: Profile): Narrative {
  const { air, place, windows, smogTrap, advisory } = facts;
  const trap =
    smogTrap?.level === "high"
      ? " Low wind under a shallow mixing layer will keep smog trapped near the ground for the next 12 hours."
      : "";
  const briefing = `${place.name}: CPCB AQI ${air.cpcb.aqi} (${air.cpcb.category}). PM2.5 has averaged ${air.pm25Avg24h} µg/m³ over 24 hours, ${air.whoMultiple} times the WHO daily guideline. ${advisory.health}${trap}`;
  const adviceFor = (slot: PreferredSlot): string => {
    const summary = windows.slots.find((s) => s.slot === slot);
    return summary ? slotAdvice(summary, facts, profile) : OUTSIDE_WINDOW;
  };
  const dayPlan = {
    morning: adviceFor("morning"),
    afternoon: adviceFor("afternoon"),
    evening: adviceFor("evening"),
  };
  const why = Object.fromEntries(facts.actions.map((a) => [a.id, a.why]));
  const communityNotice = `Air alert for ${place.name}: CPCB AQI ${air.cpcb.aqi} (${air.cpcb.category}). Cleanest time is around ${formatWhen(windows.bestHour.time, air.observedAt)}. Let's help each other: no burning of leaves or garbage, wet-sweep instead of dry sweeping, share school and office rides, and check on elderly neighbours. Shared via SaafHawa.`;
  return { briefing, dayPlan, why, communityNotice };
}

const CHAT_ANSWERS: { keywords: RegExp; answer: string }[] = [
  {
    keywords: /mask|n95|respirator/i,
    answer:
      "Use a well-fitted N95 or FFP2 respirator: press the nose clip and check there are no gaps. Cloth and surgical masks leak around the edges and stop little fine smog. Replace it when breathing through it gets harder.",
  },
  {
    keywords: /purifier|filter|hepa|cadr/i,
    answer:
      "Pick a purifier with a CADR of about 5 times the room volume per hour, run it on high in one closed room (usually the bedroom), and keep doors and windows shut. A box fan with a MERV-13 filter taped to it is a cheap alternative.",
  },
  {
    keywords: /child|kid|school|play/i,
    answer:
      "On Poor or worse days move play indoors or to the cleanest hour shown in your plan, keep sessions short, and avoid busy roads. Ask the school about indoor assemblies and sport during smog episodes.",
  },
  {
    keywords: /run|jog|exercise|walk|gym|yoga/i,
    answer:
      "Exercise indoors on smoggy days; heavy breathing pulls in several times more particles. If you go out, choose the cleanest hour in your plan and a route away from main roads.",
  },
  {
    keywords: /plant/i,
    answer:
      "Houseplants are pleasant but remove very little PM2.5 at normal room densities. A purifier or DIY filter fan in a closed room does far more.",
  },
];

/** Built-in chat answer, used when Gemini is not configured or fails. */
export function fallbackChatAnswer(question: string): string {
  const match = CHAT_ANSWERS.find((entry) => entry.keywords.test(question));
  return (
    match?.answer ??
    "I can help with masks, purifiers, ventilation, children's outdoor time, exercise, commuting and cooking or heating smoke during smog. Try asking about one of those."
  );
}
