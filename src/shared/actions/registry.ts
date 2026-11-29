/**
 * The ordered list of action rules and the one function that runs them. A new recommendation is
 * added by writing a rule and listing it here; nothing that runs the list changes.
 */
import type { Action } from "../types.js";
import { carpool, quietRoute, swapCar, swapOpenVehicle } from "./commute.js";
import { cleanCooking, cleanHeating, keepItUp } from "./home-energy.js";
import { filterBedroom, sealWindows, ventKitchen } from "./indoor.js";
import { shiftOutdoor, ventilateAtBestHour, wearN95 } from "./routine.js";
import type { ActionContext, ActionRule } from "./rule.js";

/** Every rule, in the order its action is shown: routine, then indoor, then sustainable swaps. */
export const ACTION_RULES: readonly ActionRule[] = [
  shiftOutdoor,
  wearN95,
  ventilateAtBestHour,
  filterBedroom,
  sealWindows,
  ventKitchen,
  swapCar,
  swapOpenVehicle,
  carpool,
  quietRoute,
  cleanCooking,
  cleanHeating,
];

/**
 * Builds the personalised action list across the three pillars. Every impact value is computed by
 * a rule from the profile and the forecast. A household with no swap left still gets one
 * sustainable action: credit for what it already does.
 */
export function buildActions(context: ActionContext, rules = ACTION_RULES): Action[] {
  const actions = rules.flatMap((rule) => rule(context) ?? []);
  const hasSwap = actions.some((a) => a.pillar === "alternative");
  return hasSwap ? actions : [...actions, keepItUp(context)];
}
