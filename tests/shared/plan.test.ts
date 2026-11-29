import { describe, expect, it } from "vitest";
import { buildAdvisory } from "../../src/shared/advisory";
import { carSwapSavings } from "../../src/shared/alternatives";
import { analyseWindows, assessSmogTrap, formatHour } from "../../src/shared/forecast";
import { indoorRatio, percentCut } from "../../src/shared/impact";
import { InsufficientDataError, buildFacts } from "../../src/shared/plan";
import type { Profile } from "../../src/shared/types";
import { DELHI, FAMILY, NOW, SENIOR_METRO, buildHourly, buildReading } from "../fixtures";

const ids = (profile: Profile): string[] =>
  buildFacts(DELHI, buildReading(), profile).actions.map((a) => a.id);

describe("forecast windows", () => {
  it("finds the cleanest and dirtiest daytime hours in the next 24 h", () => {
    const windows = analyseWindows(buildHourly(), NOW);
    expect(windows).not.toBeNull();
    expect(windows!.bestHour.pm25).toBeLessThan(windows!.worstHour.pm25);
    expect(windows!.slots.map((s) => s.slot)).toEqual(["morning", "afternoon", "evening"]);
  });

  it("returns null without PM2.5 data", () => {
    expect(
      analyseWindows(
        buildHourly(() => null),
        NOW,
      ),
    ).toBeNull();
  });

  it("formats hours in 12-hour time", () => {
    expect(formatHour("2026-11-28T00:00")).toBe("12 AM");
    expect(formatHour("2026-11-28T07:00")).toBe("7 AM");
    expect(formatHour("2026-11-28T15:00")).toBe("3 PM");
  });
});

describe("smog trap", () => {
  it("flags a shallow, still boundary layer as high risk", () => {
    expect(assessSmogTrap(buildHourly(), NOW)?.level).toBe("high");
  });

  it("reports low risk with deep mixing and wind", () => {
    const windy = buildHourly(undefined, { windKmh: 20, boundaryLayerM: 1500 });
    expect(assessSmogTrap(windy, NOW)?.level).toBe("low");
  });

  it("returns null without weather data", () => {
    expect(assessSmogTrap(buildHourly(undefined, { windKmh: null }), NOW)).toBeNull();
  });
});

describe("impact maths", () => {
  it("a purifier lowers the indoor/outdoor ratio", () => {
    expect(indoorRatio(0.7, 250, 45)).toBeLessThan(indoorRatio(0.7, 0, 45));
  });

  it("percentCut never goes negative and handles zero", () => {
    expect(percentCut(100, 30)).toBe(70);
    expect(percentCut(100, 150)).toBe(0);
    expect(percentCut(0, 10)).toBe(0);
  });

  it("car swap savings scale with distance", () => {
    expect(carSwapSavings(10).co2).toBeCloseTo(2.8, 1);
    expect(carSwapSavings(20).rupees).toBeGreaterThan(carSwapSavings(10).rupees);
  });
});

describe("advisory", () => {
  it("only lists groups that live in the household", () => {
    const groups = buildAdvisory("Severe", SENIOR_METRO).groups.map((g) => g.group);
    expect(groups).toEqual(["Older adults", "Asthma, heart or pregnancy"]);
  });
});

describe("buildFacts personalisation", () => {
  it("gives a car-commuting family commute swaps and an outdoor-timing shift", () => {
    expect(ids(FAMILY)).toEqual(
      expect.arrayContaining(["shift-outdoor", "n95", "swap-car", "carpool"]),
    );
  });

  it("gives a senior on the metro a purifier routine and no car swap", () => {
    const list = ids(SENIOR_METRO);
    expect(list).toContain("run-purifier");
    expect(list).not.toContain("swap-car");
    expect(list).toContain("keep-it-up");
  });

  it("covers all three pillars with a numeric impact on every action", () => {
    const facts = buildFacts(DELHI, buildReading(), FAMILY);
    expect(new Set(facts.actions.map((a) => a.pillar))).toEqual(
      new Set(["routine", "indoor", "alternative"]),
    );
    for (const a of facts.actions) expect(a.impact.text).toContain(String(a.impact.value));
  });

  it("explains the maths behind every action for every kind of household", () => {
    const households: Profile[] = [
      FAMILY,
      SENIOR_METRO,
      { ...FAMILY, commuteMode: "two_wheeler", cookingFuel: "kerosene", heating: "coal_wood" },
      { ...FAMILY, commuteMode: "cycle", hasPurifier: true, purifierCadr: 300 },
    ];
    for (const profile of households) {
      for (const a of buildFacts(DELHI, buildReading(), profile).actions) {
        expect(a.impact.basis.length, a.id).toBeGreaterThan(40);
        expect(a.impact.basis, a.id).toMatch(/\d/);
        expect(a.impact.basis, a.id).not.toMatch(/undefined|NaN/);
      }
    }
  });

  it("shows the car-swap formula with the household's own distance", () => {
    const swap = buildFacts(DELHI, buildReading(), FAMILY).actions.find((a) => a.id === "swap-car");
    expect(swap?.impact.basis).toContain(`${FAMILY.commuteKm} km each way`);
  });

  it("converts the 24-hour PM2.5 into a cigarette equivalent", () => {
    const { air } = buildFacts(DELHI, buildReading(), FAMILY);
    expect(air.cigarettes).toBeCloseTo(air.pm25Avg24h / 22, 1);
  });

  it("suggests cleaner fuels for solid-fuel homes", () => {
    const list = ids({ ...FAMILY, cookingFuel: "biomass", heating: "coal_wood" });
    expect(list).toEqual(expect.arrayContaining(["clean-cooking", "clean-heating"]));
    expect(list).not.toContain("kitchen-exhaust");
  });

  it("suggests quiet routes for walkers and an enclosed swap for two-wheelers", () => {
    expect(ids({ ...FAMILY, commuteMode: "walk" })).toContain("quiet-route");
    expect(ids({ ...FAMILY, commuteMode: "two_wheeler" })).toContain("swap-open-vehicle");
  });

  it("computes totals with a real exposure cut and car savings", () => {
    const { totals, air } = buildFacts(DELHI, buildReading(), FAMILY);
    expect(totals.exposureCutPct).toBeGreaterThan(20);
    expect(totals.co2KgPerDay).toBe(carSwapSavings(15).co2);
    expect(air.whoMultiple).toBeGreaterThan(5);
  });

  it("throws when there is no PM2.5 to plan with", () => {
    const reading = buildReading(buildHourly(() => null));
    expect(() => buildFacts(DELHI, reading, FAMILY)).toThrow(InsufficientDataError);
  });
});
