/**
 * Prompts and fallback text: user data stays inside delimiters, the chosen language is requested,
 * the fallback narrative cites only engine numbers, and built-in chat answers match topics.
 */
import { describe, expect, it } from "vitest";
import { fallbackChatAnswer, fallbackNarrative } from "../../../src/server/ai/fallback";
import { collectNumbers, isGrounded } from "../../../src/server/ai/grounding";
import { chatInstruction, planInstruction, planUserTurn } from "../../../src/server/ai/prompt";
import { buildFacts } from "../../../src/shared/plan";
import { DELHI, FAMILY, buildReading } from "../../fixtures";

describe("prompts and fallback text", () => {
  const facts = buildFacts(DELHI, buildReading(), FAMILY);

  it("keeps user data inside delimiters and asks for the chosen language", () => {
    expect(planUserTurn(facts, FAMILY)).toMatch(/^<facts>\n\{.*\}\n<\/facts>/s);
    expect(planInstruction("hi")).toContain("Hindi");
    expect(chatInstruction("en")).not.toContain("<air>");
  });

  it("fallback narrative uses only engine numbers", () => {
    const narrative = fallbackNarrative(facts, FAMILY);
    const allowed = collectNumbers([facts, FAMILY]);
    for (const text of [
      narrative.briefing,
      narrative.communityNotice,
      ...Object.values(narrative.dayPlan),
    ]) {
      expect(isGrounded(text, allowed)).toBe(true);
    }
    expect(Object.keys(narrative.why)).toEqual(facts.actions.map((a) => a.id));
  });

  it("built-in chat answers match topics and offer help otherwise", () => {
    expect(fallbackChatAnswer("best purifier?")).toContain("CADR");
    expect(fallbackChatAnswer("can kids play")).toContain("play");
    expect(fallbackChatAnswer("tell me a joke")).toContain("I can help");
  });
});
