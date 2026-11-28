import { action, exposure, MODE_LABEL } from "./action-helpers.js";
import {
  CARPOOL_OCCUPANTS,
  CLEAN_COOKING_REDUCTION,
  CLEAN_HEATING_REDUCTION,
  CO2_KG_PER_KM,
  MODE_EXPOSURE_FACTOR,
  QUIET_ROUTE_REDUCTION,
  RUPEES_PER_KM,
  WORKDAYS_PER_MONTH,
  percentCut,
  round1,
} from "./impact.js";
import type { Action, Profile } from "./types.js";

/** Commute swaps are compared with a bus for CO₂ and a metro for fare, whichever saves less. */
const SWAP_CO2_PER_KM = Math.max(CO2_KG_PER_KM.bus, CO2_KG_PER_KM.metro);
const SWAP_RUPEES_PER_KM = Math.max(RUPEES_PER_KM.bus, RUPEES_PER_KM.metro);

/**
 * Daily CO₂ and monthly money saved by replacing a car commute with a metro or bus.
 * @param commuteKm - One-way distance in km.
 */
export function carSwapSavings(commuteKm: number): { co2: number; rupees: number } {
  const dailyKm = commuteKm * 2;
  return {
    co2: round1((CO2_KG_PER_KM.car - SWAP_CO2_PER_KM) * dailyKm),
    rupees: Math.round((RUPEES_PER_KM.car - SWAP_RUPEES_PER_KM) * dailyKm * WORKDAYS_PER_MONTH),
  };
}

function commuteSwap(profile: Profile): Action | null {
  const mode = profile.commuteMode;
  if (mode === "car") {
    const { co2, rupees } = carSwapSavings(profile.commuteKm);
    return action(
      "swap-car",
      "alternative",
      "Take the metro or bus instead of driving",
      "Vehicle exhaust is a major source of winter PM2.5 and NO₂ in Indian cities; fewer cars means less smog for everyone.",
      {
        metric: "co2",
        value: co2,
        unit: "kg CO₂/day",
        text: `Saves about ${co2} kg CO₂ a day and ₹${rupees} a month`,
      },
    );
  }
  if (mode === "two_wheeler" || mode === "auto") {
    const cut = percentCut(MODE_EXPOSURE_FACTOR[mode], MODE_EXPOSURE_FACTOR.bus);
    return action(
      "swap-open-vehicle",
      "alternative",
      `Swap the ${MODE_LABEL[mode]} for a closed bus or metro`,
      "Open vehicles sit in the exhaust plume of traffic; enclosed public transport keeps you out of it.",
      exposure(cut, "About {v} less PM2.5 inhaled on the commute"),
    );
  }
  return null;
}

/** Sustainable swaps for commute, cooking and heating, with computed impact. */
export function alternativeActions(profile: Profile): Action[] {
  const actions: Action[] = [];
  const swap = commuteSwap(profile);
  if (swap) actions.push(swap);
  if (profile.commuteMode === "car") {
    const co2 = round1(CO2_KG_PER_KM.car * profile.commuteKm * 2 * (1 - 1 / CARPOOL_OCCUPANTS));
    actions.push(
      action(
        "carpool",
        "alternative",
        "On driving days, carpool with two colleagues",
        "Sharing a ride splits the same exhaust between three people.",
        {
          metric: "co2",
          value: co2,
          unit: "kg CO₂/day",
          text: `Cuts your share by about ${co2} kg CO₂ a day`,
        },
      ),
    );
  }
  if (profile.commuteMode === "walk" || profile.commuteMode === "cycle") {
    actions.push(
      action(
        "quiet-route",
        "alternative",
        "Choose side streets and park routes",
        "PM2.5 drops quickly a few metres away from heavy traffic.",
        exposure(Math.round(QUIET_ROUTE_REDUCTION * 100), "About {v} less PM2.5 on the route"),
      ),
    );
  }
  if (profile.cookingFuel === "biomass" || profile.cookingFuel === "kerosene") {
    actions.push(
      action(
        "clean-cooking",
        "alternative",
        "Switch cooking to LPG or an induction cooktop",
        "Wood, dung and kerosene smoke is one of the largest indoor PM2.5 sources in Indian homes; PMUY can subsidise LPG.",
        exposure(
          Math.round(CLEAN_COOKING_REDUCTION * 100),
          "About {v} less household PM2.5 exposure",
        ),
        "invest",
      ),
    );
  }
  if (profile.heating === "coal_wood") {
    actions.push(
      action(
        "clean-heating",
        "alternative",
        "Replace the angithi with an electric heater",
        "Burning coal or wood indoors adds smoke and carbon monoxide to a closed winter room.",
        exposure(
          Math.round(CLEAN_HEATING_REDUCTION * 100),
          "About {v} less indoor PM2.5 while heating",
        ),
        "invest",
      ),
    );
  }
  if (actions.length === 0) actions.push(keepItUp(profile));
  return actions;
}

function keepItUp(profile: Profile): Action {
  const km = Math.max(profile.commuteKm, 1) * 2;
  const co2 = round1((CO2_KG_PER_KM.car - CO2_KG_PER_KM[profile.commuteMode]) * km);
  return action(
    "keep-it-up",
    "alternative",
    "Keep your low-emission habits and share them",
    `Your ${MODE_LABEL[profile.commuteMode]} commute and clean fuel already beat a car-and-solid-fuel household.`,
    {
      metric: "co2",
      value: co2,
      unit: "kg CO₂/day",
      text: `You avoid about ${co2} kg CO₂ a day versus driving`,
    },
  );
}
