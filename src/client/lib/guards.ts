/**
 * Runtime type guards for data the browser did not create: API replies and saved localStorage
 * entries. Each one checks the shape a component relies on, so nothing is asserted with a cast.
 */
import { isRecord } from "../../shared/records";
import type { Place, PlanResponse } from "../../shared/types";

/** True for a place with a name, a region and numeric coordinates. */
export function isPlace(value: unknown): value is Place {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.region === "string" &&
    typeof value.latitude === "number" &&
    typeof value.longitude === "number"
  );
}

/** True when the computed facts have the reading, actions and totals the results view renders. */
function hasFacts(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.air) || !isRecord(value.air.cpcb)) return false;
  return (
    typeof value.air.cpcb.aqi === "number" &&
    isPlace(value.place) &&
    Array.isArray(value.actions) &&
    isRecord(value.totals)
  );
}

/** True for a plan reply: computed facts, the narrative text, the hourly series and the AI mode. */
export function isPlanResponse(value: unknown): value is PlanResponse {
  return (
    isRecord(value) &&
    hasFacts(value.facts) &&
    isRecord(value.narrative) &&
    typeof value.narrative.briefing === "string" &&
    Array.isArray(value.hourly) &&
    isRecord(value.ai) &&
    (value.ai.mode === "gemini" || value.ai.mode === "fallback")
  );
}
