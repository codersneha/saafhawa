/**
 * Turns computed facts into the plan narrative with Gemini, validates and grounds the reply,
 * merges it field by field with the fallback, and caches it.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Narrative, PlanFacts, Profile } from "../../shared/types.js";
import { TtlCache } from "../cache.js";
import { errorName } from "../errors.js";
import { fallbackNarrative } from "./fallback.js";
import type { AiClient } from "./gemini.js";
import { collectNumbers, isGrounded } from "./grounding.js";
import { narrativeJsonSchema, planInstruction, planUserTurn } from "./prompt.js";
import { LIMITS } from "../limits.js";
import { logger } from "../logger.js";

/** Longest field we will display; longer text (or a missing field) falls back for that field only. */
const MAX_FIELD = 1200;
const field = z.string().optional();
const geminiSchema = z.object({
  briefing: field,
  morning: field,
  afternoon: field,
  evening: field,
  communityNotice: field,
  why: z.array(z.object({ id: z.string(), text: z.string() })).default([]),
});

/** Narrative plus whether Gemini or the built-in fallback wrote it. */
export interface NarrativeResult {
  narrative: Narrative;
  mode: "gemini" | "fallback";
  model: string | null;
}

/** Cached narratives keyed by a hash of the facts and profile. Exported so tests can reset it. */
export const narrativeCache = new TtlCache<NarrativeResult>(
  LIMITS.cache.narrativeTtlMs,
  LIMITS.cache.narrativeMaxEntries,
);

const TAB = 9;
const NEWLINE = 10;
const SPACE = 32;
const DELETE = 127;

function isControl(char: string): boolean {
  const code = char.charCodeAt(0);
  return (code < SPACE && code !== TAB && code !== NEWLINE) || code === DELETE;
}

/** Strips control characters and markdown emphasis that would render as clutter. */
export function cleanText(text: string): string {
  return Array.from(text)
    .filter((char) => !isControl(char))
    .join("")
    .replace(/[*_#`]+/g, "")
    .trim();
}

/** Keeps a Gemini field only when it is grounded; otherwise uses the deterministic text. */
function pick(candidate: string | undefined, fallback: string, allowed: Set<number>): string {
  if (!candidate) return fallback;
  const cleaned = cleanText(candidate);
  const usable = cleaned.length > 0 && cleaned.length <= MAX_FIELD && isGrounded(cleaned, allowed);
  return usable ? cleaned : fallback;
}

/** Merges a validated Gemini reply with the fallback, field by field. */
function mergeNarrative(
  reply: z.infer<typeof geminiSchema>,
  fallback: Narrative,
  allowed: Set<number>,
): Narrative {
  const why: Record<string, string> = {};
  for (const [id, text] of Object.entries(fallback.why)) {
    why[id] = pick(reply.why.find((w) => w.id === id)?.text, text, allowed);
  }
  return {
    briefing: pick(reply.briefing, fallback.briefing, allowed),
    dayPlan: {
      morning: pick(reply.morning, fallback.dayPlan.morning, allowed),
      afternoon: pick(reply.afternoon, fallback.dayPlan.afternoon, allowed),
      evening: pick(reply.evening, fallback.dayPlan.evening, allowed),
    },
    why,
    communityNotice: pick(reply.communityNotice, fallback.communityNotice, allowed),
  };
}

function cacheKey(facts: PlanFacts, profile: Profile): string {
  return createHash("sha256").update(JSON.stringify({ facts, profile })).digest("hex");
}

/**
 * Produces the plan narrative. Gemini personalises the explanations; the engine owns every
 * number. Falls back to deterministic text when Gemini is missing, fails or invents numbers.
 */
export async function generateNarrative(
  facts: PlanFacts,
  profile: Profile,
  ai: AiClient | null,
): Promise<NarrativeResult> {
  const fallback = fallbackNarrative(facts, profile);
  if (!ai) return { narrative: fallback, mode: "fallback", model: null };
  const key = cacheKey(facts, profile);
  const cached = narrativeCache.get(key);
  if (cached) return cached;
  try {
    const { text, model } = await ai.generateJson(
      planInstruction(profile.language),
      planUserTurn(facts, profile),
      narrativeJsonSchema(facts.actions.map((a) => a.id)),
    );
    const reply = geminiSchema.parse(JSON.parse(text));
    const allowed = collectNumbers([facts, profile]);
    const result: NarrativeResult = {
      narrative: mergeNarrative(reply, fallback, allowed),
      mode: "gemini",
      model,
    };
    narrativeCache.set(key, result);
    return result;
  } catch (error) {
    logger.warn("Narrative fell back to built-in text", { error: errorName(error) });
    return { narrative: fallback, mode: "fallback", model: null };
  }
}
