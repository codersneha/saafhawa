/**
 * Number grounding: invented numbers are rejected, known ones accepted within tolerance,
 * Devanagari digits read, pollutant names ignored, and text cleaned.
 */
import { describe, expect, it } from "vitest";
import { collectNumbers, isGrounded, numbersIn } from "../../../src/server/ai/grounding";
import { cleanText } from "../../../src/server/ai/narrative";

describe("grounding", () => {
  it("ignores pollutant and filter names", () => {
    expect(numbersIn("PM2.5 and PM10, NO₂, CO₂, an N95 and MERV-13")).toEqual([]);
  });

  it("reads Devanagari digits and thousands separators", () => {
    expect(numbersIn("AQI ३४० and 1,200 m³")).toEqual([340, 1200]);
  });

  it("accepts known numbers within tolerance and small counts, rejects invented ones", () => {
    const allowed = new Set([173, 11.5]);
    expect(isGrounded("PM2.5 is 173, 11.5 times the guideline, for 2 children", allowed)).toBe(
      true,
    );
    expect(isGrounded("This cuts risk by 93%", allowed)).toBe(false);
  });

  it("collects numbers from nested objects and strings", () => {
    const found = collectNumbers({ a: 1, b: ["about 62% less", { c: 4.2 }] });
    expect([...found]).toEqual(expect.arrayContaining([1, 62, 4.2]));
  });

  it("cleanText strips control characters and markdown", () => {
    expect(cleanText("**Hi**\u0007 there")).toBe("Hi there");
  });
});

describe("Hindi grounding", () => {
  it("ignores N95 and PM2.5 written in Devanagari", () => {
    expect(numbersIn("बाहर एन95 मास्क पहनें, पीएम2.5 और पीएम 10 ज़्यादा है")).toEqual([]);
  });
});
