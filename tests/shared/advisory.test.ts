/**
 * Health advisory: category statements and the sensitive-member rule.
 */
import { describe, expect, it } from "vitest";
import { buildAdvisory } from "../../src/shared/advisory";
import { SENIOR_METRO } from "../fixtures";

describe("advisory", () => {
  it("only lists groups that live in the household", () => {
    const groups = buildAdvisory("Severe", SENIOR_METRO).groups.map((g) => g.group);
    expect(groups).toEqual(["Older adults", "Asthma, heart or pregnancy"]);
  });
});
