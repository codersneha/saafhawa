/**
 * Action registry: every listed rule runs in order, a new rule needs only a list entry, and a
 * household with no swap left still gets one sustainable action.
 */
import { describe, expect, it } from "vitest";
import { ACTION_RULES, buildActions } from "../../../src/shared/actions/registry";
import type { ActionContext, ActionRule } from "../../../src/shared/actions/rule";
import { analyseWindows } from "../../../src/shared/forecast";
import { FAMILY, NOW, SENIOR_METRO, buildHourly } from "../../fixtures";

const windows = analyseWindows(buildHourly(), NOW);
if (!windows) throw new Error("fixture forecast has no windows");
const context = (profile = FAMILY, level = 4): ActionContext => ({
  profile,
  level,
  windows,
  observedAt: NOW,
});

describe("action registry", () => {
  it("runs the rules in order and gives every action a worked basis", () => {
    const actions = buildActions(context());
    expect(actions.map((a) => a.id)).toEqual([
      "shift-outdoor",
      "n95",
      "ventilate-best-hour",
      "diy-filter",
      "seal-windows",
      "kitchen-exhaust",
      "swap-car",
      "carpool",
    ]);
    for (const a of actions) expect(a.impact.basis.length).toBeGreaterThan(20);
  });

  it("runs a rule it has never seen without any other change (open for extension)", () => {
    const custom: ActionRule = () => ({
      id: "custom",
      pillar: "routine",
      title: "A new rule",
      why: "Added by listing it.",
      impact: { metric: "exposure", value: 1, unit: "%", text: "1%", basis: "test" },
      cost: "free",
    });
    expect(buildActions(context(), [custom]).map((a) => a.id)).toEqual(["custom", "keep-it-up"]);
  });

  it("credits a household that has no sustainable swap left", () => {
    const ids = buildActions(context(SENIOR_METRO, 1)).map((a) => a.id);
    expect(ids).toContain("keep-it-up");
    expect(ids).not.toContain("n95");
  });

  it("lists each rule once", () => {
    expect(new Set(ACTION_RULES).size).toBe(ACTION_RULES.length);
  });
});
