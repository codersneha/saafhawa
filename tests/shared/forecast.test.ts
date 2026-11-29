/**
 * Forecast reading: clean and dirty windows and the smog-trap indicator.
 */
import { describe, expect, it } from "vitest";
import { analyseWindows, assessSmogTrap, formatHour } from "../../src/shared/forecast";
import { NOW, buildHourly } from "../fixtures";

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
