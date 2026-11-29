import { action, co2Saved, exposure, MODE_LABEL } from "./action-helpers.js";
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
    return action({
      id: "swap-car",
      pillar: "alternative",
      title: "Take the metro or bus instead of driving",
      why: "Vehicle exhaust is a major source of winter PM2.5 and NO₂ in Indian cities; fewer cars means less smog for everyone.",
      impact: co2Saved(
        co2,
        `Saves about ${co2} kg CO₂ a day and ₹${rupees} a month`,
        `${profile.commuteKm} km each way × 2 trips × (${CO2_KG_PER_KM.car} kg CO₂/km by car − ${SWAP_CO2_PER_KM} by bus or metro). Money: (₹${RUPEES_PER_KM.car}/km running cost − ₹${SWAP_RUPEES_PER_KM}/km fare) × ${profile.commuteKm * 2} km × ${WORKDAYS_PER_MONTH} workdays.`,
      ),
    });
  }
  if (mode === "two_wheeler" || mode === "auto") {
    const cut = percentCut(MODE_EXPOSURE_FACTOR[mode], MODE_EXPOSURE_FACTOR.bus);
    return action({
      id: "swap-open-vehicle",
      pillar: "alternative",
      title: `Swap the ${MODE_LABEL[mode]} for a closed bus or metro`,
      why: "Open vehicles sit in the exhaust plume of traffic; enclosed public transport keeps you out of it.",
      impact: exposure(
        cut,
        "About {v} less PM2.5 inhaled on the commute",
        `On-road studies put in-vehicle PM2.5 at about ${MODE_EXPOSURE_FACTOR[mode]}× the city average on a ${MODE_LABEL[mode]} and ${MODE_EXPOSURE_FACTOR.bus}× in an enclosed bus, so the cut is 1 − ${MODE_EXPOSURE_FACTOR.bus}/${MODE_EXPOSURE_FACTOR[mode]}.`,
      ),
    });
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
      action({
        id: "carpool",
        pillar: "alternative",
        title: "On driving days, carpool with two colleagues",
        why: "Sharing a ride splits the same exhaust between three people.",
        impact: co2Saved(
          co2,
          `Cuts your share by about ${co2} kg CO₂ a day`,
          `${CO2_KG_PER_KM.car} kg CO₂/km × ${profile.commuteKm * 2} km a day, shared by ${CARPOOL_OCCUPANTS} people, so your share falls by two thirds.`,
        ),
      }),
    );
  }
  if (profile.commuteMode === "walk" || profile.commuteMode === "cycle") {
    actions.push(
      action({
        id: "quiet-route",
        pillar: "alternative",
        title: "Choose side streets and park routes",
        why: "PM2.5 drops quickly a few metres away from heavy traffic.",
        impact: exposure(
          Math.round(QUIET_ROUTE_REDUCTION * 100),
          "About {v} less PM2.5 on the route",
          `Roadside studies find PM2.5 a few streets away from heavy traffic about ${Math.round(QUIET_ROUTE_REDUCTION * 100)}% lower than on the main road; this is a mid-range value.`,
        ),
      }),
    );
  }
  if (profile.cookingFuel === "biomass" || profile.cookingFuel === "kerosene") {
    actions.push(
      action({
        id: "clean-cooking",
        pillar: "alternative",
        title: "Switch cooking to LPG or an induction cooktop",
        why: "Wood, dung and kerosene smoke is one of the largest indoor PM2.5 sources in Indian homes; PMUY can subsidise LPG.",
        impact: exposure(
          Math.round(CLEAN_COOKING_REDUCTION * 100),
          "About {v} less household PM2.5 exposure",
          `Household air pollution studies in India find PM2.5 exposure falls by about ${Math.round(CLEAN_COOKING_REDUCTION * 100)}% after moving from solid fuel or kerosene to LPG or electric cooking.`,
        ),
        cost: "invest",
      }),
    );
  }
  if (profile.heating === "coal_wood") {
    actions.push(
      action({
        id: "clean-heating",
        pillar: "alternative",
        title: "Replace the angithi with an electric heater",
        why: "Burning coal or wood indoors adds smoke and carbon monoxide to a closed winter room.",
        impact: exposure(
          Math.round(CLEAN_HEATING_REDUCTION * 100),
          "About {v} less indoor PM2.5 while heating",
          `An electric heater burns nothing in the room; about ${Math.round(CLEAN_HEATING_REDUCTION * 100)}% lower indoor PM2.5 during heating hours is a conservative estimate.`,
        ),
        cost: "invest",
      }),
    );
  }
  if (actions.length === 0) actions.push(keepItUp(profile));
  return actions;
}

function keepItUp(profile: Profile): Action {
  const km = Math.max(profile.commuteKm, 1) * 2;
  const co2 = round1((CO2_KG_PER_KM.car - CO2_KG_PER_KM[profile.commuteMode]) * km);
  return action({
    id: "keep-it-up",
    pillar: "alternative",
    title: "Keep your low-emission habits and share them",
    why: `Your ${MODE_LABEL[profile.commuteMode]} commute and clean fuel already beat a car-and-solid-fuel household.`,
    impact: co2Saved(
      co2,
      `You avoid about ${co2} kg CO₂ a day versus driving`,
      `${km} km a day × (${CO2_KG_PER_KM.car} kg CO₂/km by car − ${CO2_KG_PER_KM[profile.commuteMode]} by ${MODE_LABEL[profile.commuteMode]}).`,
    ),
  });
}
