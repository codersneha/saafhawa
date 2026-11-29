/**
 * CPCB AQI: breakpoints, sub-indices, averaging and the overall index.
 */
import { describe, expect, it } from "vitest";
import { categoryOf, computeCpcbAqi, subIndex, trailingMean } from "../../src/shared/cpcb";
import { NOW, buildHourly } from "../fixtures";

describe("CPCB sub-index", () => {
  it.each([
    ["pm25", 0, 0],
    ["pm25", 30, 50],
    ["pm25", 60, 100],
    ["pm25", 90, 200],
    ["pm25", 120, 300],
    ["pm25", 250, 400],
    ["pm10", 100, 100],
    ["pm10", 350, 300],
    ["no2", 180, 200],
    ["o3", 208, 300],
    ["so2", 80, 100],
    ["co", 10, 200],
  ] as const)("%s at %d maps to %d", (pollutant, value, expected) => {
    expect(subIndex(pollutant, value)).toBe(expected);
  });

  it("interpolates linearly inside a band", () => {
    expect(subIndex("pm25", 75)).toBe(150);
  });

  it("caps at 500 and treats negatives as zero", () => {
    expect(subIndex("pm25", 900)).toBe(500);
    expect(subIndex("pm25", -4)).toBe(0);
  });
});

describe("CPCB category", () => {
  it.each([
    [0, "Good"],
    [50, "Good"],
    [51, "Satisfactory"],
    [150, "Moderate"],
    [250, "Poor"],
    [350, "Very Poor"],
    [450, "Severe"],
  ] as const)("AQI %d is %s", (aqi, category) => {
    expect(categoryOf(aqi)).toBe(category);
  });
});

describe("trailingMean", () => {
  it("averages only the hours inside the window", () => {
    const hourly = buildHourly(() => 100);
    expect(trailingMean(hourly, "pm25", { hours: 24, until: NOW })).toBe(100);
  });

  it("returns null when less than half the window has data", () => {
    const hourly = buildHourly(() => null);
    expect(trailingMean(hourly, "pm25", { hours: 24, until: NOW })).toBeNull();
  });
});

describe("computeCpcbAqi", () => {
  it("picks the highest sub-index and names the dominant pollutant", () => {
    const result = computeCpcbAqi(
      buildHourly(() => 200),
      {},
      NOW,
    );
    expect(result.dominant).toBe("pm25");
    expect(result.aqi).toBe(subIndex("pm25", 200));
    expect(result.category).toBe("Very Poor");
  });

  it("converts CO from µg/m³ to mg/m³", () => {
    const result = computeCpcbAqi(
      buildHourly(() => 10, { co: 12000 }),
      {},
      NOW,
    );
    expect(result.subIndices.co).toBe(subIndex("co", 12));
    expect(result.dominant).toBe("co");
  });

  it("falls back to current values when history is missing", () => {
    const empty = buildHourly(() => null, { pm10: null, no2: null, o3: null, so2: null, co: null });
    const result = computeCpcbAqi(empty, { pm25: 45 }, NOW);
    expect(result.aqi).toBe(subIndex("pm25", 45));
  });
});
