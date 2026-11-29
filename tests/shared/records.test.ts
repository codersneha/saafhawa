import { describe, expect, it } from "vitest";
import { entriesOf, isRecord } from "../../src/shared/records";

describe("records", () => {
  it("recognises plain objects only", () => {
    expect(isRecord({ a: 1 })).toBe(true);
    expect(isRecord(new Error("x"))).toBe(true);
    for (const value of [null, undefined, [], "text", 3]) expect(isRecord(value)).toBe(false);
  });

  it("lists entries with their typed keys", () => {
    const labels: Record<"car" | "bus", string> = { car: "Car", bus: "Bus" };
    expect(entriesOf(labels)).toEqual([
      ["car", "Car"],
      ["bus", "Bus"],
    ]);
  });
});
