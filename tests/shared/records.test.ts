/**
 * Typed record helpers.
 */
import { describe, expect, it } from "vitest";
import { isRecord } from "../../src/shared/records";

describe("records", () => {
  it("recognises plain objects only", () => {
    expect(isRecord({ a: 1 })).toBe(true);
    expect(isRecord(new Error("x"))).toBe(true);
    for (const value of [null, undefined, [], "text", 3]) expect(isRecord(value)).toBe(false);
  });
});
