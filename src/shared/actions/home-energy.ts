/**
 * Sustainable home-energy rules: clean cooking and clean heating, plus the encouragement shown when
 * the household already has no swap left to make.
 */
import {
  CLEAN_COOKING_REDUCTION,
  CLEAN_HEATING_REDUCTION,
  CO2_KG_PER_KM,
  round1,
} from "../impact.js";
import type { Action } from "../types.js";
import {
  MODE_LABEL,
  action,
  asPercent,
  co2Saved,
  exposure,
  type ActionContext,
  type ActionRule,
} from "./rule.js";

/** Move from wood, dung or kerosene to LPG or induction. */
export const cleanCooking: ActionRule = ({ profile }) => {
  if (profile.cookingFuel !== "biomass" && profile.cookingFuel !== "kerosene") return null;
  return action({
    id: "clean-cooking",
    pillar: "alternative",
    title: "Switch cooking to LPG or an induction cooktop",
    why: "Wood, dung and kerosene smoke is one of the largest indoor PM2.5 sources in Indian homes; PMUY can subsidise LPG.",
    impact: exposure(
      asPercent(CLEAN_COOKING_REDUCTION),
      "About {v} less household PM2.5 exposure",
      `Household air pollution studies in India find PM2.5 exposure falls by about ${asPercent(CLEAN_COOKING_REDUCTION)}% after moving from solid fuel or kerosene to LPG or electric cooking.`,
    ),
    cost: "invest",
  });
};

/** Replace a coal or wood angithi with an electric heater. */
export const cleanHeating: ActionRule = ({ profile }) => {
  if (profile.heating !== "coal_wood") return null;
  return action({
    id: "clean-heating",
    pillar: "alternative",
    title: "Replace the angithi with an electric heater",
    why: "Burning coal or wood indoors adds smoke and carbon monoxide to a closed winter room.",
    impact: exposure(
      asPercent(CLEAN_HEATING_REDUCTION),
      "About {v} less indoor PM2.5 while heating",
      `An electric heater burns nothing in the room; about ${asPercent(CLEAN_HEATING_REDUCTION)}% lower indoor PM2.5 during heating hours is a conservative estimate.`,
    ),
    cost: "invest",
  });
};

/** Credit for habits that are already low-emission, measured against a car commute. */
export function keepItUp({ profile }: ActionContext): Action {
  const km = Math.max(profile.commuteKm, 1) * 2;
  const mode = profile.commuteMode;
  const co2 = round1((CO2_KG_PER_KM.car - CO2_KG_PER_KM[mode]) * km);
  return action({
    id: "keep-it-up",
    pillar: "alternative",
    title: "Keep your low-emission habits and share them",
    why: `Your ${MODE_LABEL[mode]} commute and clean fuel already beat a car-and-solid-fuel household.`,
    impact: co2Saved(
      co2,
      `You avoid about ${co2} kg CO₂ a day versus driving`,
      `${km} km a day × (${CO2_KG_PER_KM.car} kg CO₂/km by car − ${CO2_KG_PER_KM[mode]} by ${MODE_LABEL[mode]}).`,
    ),
  });
}
