// @vitest-environment jsdom
/**
 * Done tracker: marking actions, pruning old days and counting the streak.
 */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  dayKey,
  loadLog,
  streakOf,
  toggleDone,
  useDoneLog,
} from "../../../src/client/lib/progress";

beforeEach(() => window.localStorage.clear());

describe("done log", () => {
  it("formats local dates", () => {
    expect(dayKey(new Date(2026, 10, 9))).toBe("2026-11-09");
  });

  it("ticks, unticks and forgets days older than a month", () => {
    let log = toggleDone({ "2026-10-01": ["n95"] }, "2026-11-29", "n95");
    expect(log).toEqual({ "2026-11-29": ["n95"] });
    log = toggleDone(log, "2026-11-29", "seal-windows");
    expect(log["2026-11-29"]).toEqual(["n95", "seal-windows"]);
    log = toggleDone(toggleDone(log, "2026-11-29", "n95"), "2026-11-29", "seal-windows");
    expect(log).toEqual({});
  });

  it("counts consecutive days, allowing today to be empty so far", () => {
    const log = { "2026-11-26": ["a"], "2026-11-27": ["a"], "2026-11-28": ["b"] };
    expect(streakOf(log, "2026-11-28")).toBe(3);
    expect(streakOf(log, "2026-11-29")).toBe(3);
    expect(streakOf(log, "2026-11-30")).toBe(0);
    expect(streakOf({ ...log, "2026-11-30": ["a"] }, "2026-11-30")).toBe(1);
  });

  it("ignores corrupt or malformed storage", () => {
    window.localStorage.setItem("saafhawa:done:v1", "{bad");
    expect(loadLog()).toEqual({});
    window.localStorage.setItem(
      "saafhawa:done:v1",
      JSON.stringify({ "2026-11-29": ["ok"], hack: ["x"], "2026-11-28": [1] }),
    );
    expect(loadLog()).toEqual({ "2026-11-29": ["ok"] });
    window.localStorage.setItem("saafhawa:done:v1", "null");
    expect(loadLog()).toEqual({});
  });

  it("persists ticks across visits", () => {
    const now = () => new Date(2026, 10, 29, 9);
    const first = renderHook(() => useDoneLog(now));
    act(() => first.result.current.toggle("n95"));
    expect(first.result.current.done.has("n95")).toBe(true);
    expect(first.result.current.streak).toBe(1);
    first.unmount();
    const second = renderHook(() => useDoneLog(now));
    expect([...second.result.current.done]).toEqual(["n95"]);
  });
});
