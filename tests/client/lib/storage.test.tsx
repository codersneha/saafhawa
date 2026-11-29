// @vitest-environment jsdom
/**
 * Saved household and place: round trip, and rejection of corrupted or tampered data.
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PROFILE,
  loadSaved,
  restorePlace,
  restoreProfile,
  save,
} from "../../../src/client/lib/storage";
import { formatObserved, formatWhen } from "../../../src/client/lib/time";

afterEach(() => {
  window.localStorage.clear();
});

describe("storage and time helpers", () => {
  it("round-trips the profile and survives corrupt storage", () => {
    save({ profile: { ...DEFAULT_PROFILE, children: 4 }, place: null });
    expect(loadSaved().profile.children).toBe(4);
    window.localStorage.setItem("saafhawa:v1", "{not json");
    expect(loadSaved().profile).toEqual(DEFAULT_PROFILE);
  });

  it("formats times for people", () => {
    expect(formatWhen("2026-11-29T14:00", "2026-11-28T09:30")).toBe("2 PM tomorrow");
    expect(formatWhen("2026-11-28T14:00", "2026-11-28T09:30")).toBe("2 PM");
    expect(formatObserved("2026-11-28T14:30")).toBe("28 Nov, 2:30 PM");
  });
});

describe("restoring saved data", () => {
  it("keeps valid fields and drops stale or edited ones", () => {
    const profile = restoreProfile({
      children: 3,
      commuteMode: "teleport",
      conditions: ["asthma", "flu"],
      language: "hi",
      adults: "two",
      unknown: true,
    });
    expect(profile.children).toBe(3);
    expect(profile.commuteMode).toBe(DEFAULT_PROFILE.commuteMode);
    expect(profile.conditions).toEqual(DEFAULT_PROFILE.conditions);
    expect(profile.language).toBe("hi");
    expect(profile.adults).toBe(DEFAULT_PROFILE.adults);
    expect(profile).not.toHaveProperty("unknown");
    expect(restoreProfile("nonsense")).toEqual(DEFAULT_PROFILE);
  });

  it("accepts only complete places", () => {
    const place = { name: "Lucknow", region: "Uttar Pradesh", latitude: 26.85, longitude: 80.95 };
    expect(restorePlace(place)).toEqual(place);
    expect(restorePlace({ ...place, latitude: "26.85" })).toBeNull();
    expect(restorePlace(null)).toBeNull();
  });
});
