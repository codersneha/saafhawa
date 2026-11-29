/**
 * TTL cache: expiry, eviction of the oldest entry when full, and failures not cached.
 */
import { describe, expect, it } from "vitest";
import { TtlCache } from "../../src/server/cache";

describe("TtlCache", () => {
  it("expires entries and evicts the oldest when full", () => {
    let now = 0;
    const cache = new TtlCache<number>(1000, 2, () => now);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    expect(cache.get("a")).toBeUndefined();
    expect(cache.size).toBe(2);
    now = 2000;
    expect(cache.get("b")).toBeUndefined();
  });

  it("does not cache failures", async () => {
    const cache = new TtlCache<number>(1000, 5);
    await expect(cache.getOrSet("k", () => Promise.reject(new Error("x")))).rejects.toThrow();
    expect(await cache.getOrSet("k", async () => 7)).toBe(7);
    expect(await cache.getOrSet("k", async () => 9)).toBe(7);
  });
});
