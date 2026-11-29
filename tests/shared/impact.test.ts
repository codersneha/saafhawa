/**
 * Impact formulas: purifier effect on the indoor ratio, percent cut bounds and car-swap savings.
 */
import { describe, expect, it } from "vitest";
import { carSwapSavings } from "../../src/shared/actions/commute";
import { indoorRatio, percentCut } from "../../src/shared/impact";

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
