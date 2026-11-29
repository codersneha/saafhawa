/**
 * Sustainable commute rules: leave the car, leave the open vehicle, share the ride, or take quieter
 * streets. CO₂ and money come from per-km factors in ../impact.ts.
 */
import {
  CARPOOL_OCCUPANTS,
  CO2_KG_PER_KM,
  MODE_EXPOSURE_FACTOR,
  QUIET_ROUTE_REDUCTION,
  RUPEES_PER_KM,
  WORKDAYS_PER_MONTH,
  percentCut,
  round1,
} from "../impact.js";
import { MODE_LABEL, action, asPercent, co2Saved, exposure, type ActionRule } from "./rule.js";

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

/** Take the metro or bus instead of driving. */
export const swapCar: ActionRule = ({ profile }) => {
  if (profile.commuteMode !== "car") return null;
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
};

/** Swap a two-wheeler or auto-rickshaw for enclosed public transport. */
export const swapOpenVehicle: ActionRule = ({ profile }) => {
  const mode = profile.commuteMode;
  if (mode !== "two_wheeler" && mode !== "auto") return null;
  const open = MODE_EXPOSURE_FACTOR[mode];
  const bus = MODE_EXPOSURE_FACTOR.bus;
  return action({
    id: "swap-open-vehicle",
    pillar: "alternative",
    title: `Swap the ${MODE_LABEL[mode]} for a closed bus or metro`,
    why: "Open vehicles sit in the exhaust plume of traffic; enclosed public transport keeps you out of it.",
    impact: exposure(
      percentCut(open, bus),
      "About {v} less PM2.5 inhaled on the commute",
      `On-road studies put in-vehicle PM2.5 at about ${open}× the city average on a ${MODE_LABEL[mode]} and ${bus}× in an enclosed bus, so the cut is 1 − ${bus}/${open}.`,
    ),
  });
};

/** Carpool on the days driving cannot be avoided. */
export const carpool: ActionRule = ({ profile }) => {
  if (profile.commuteMode !== "car") return null;
  const dailyKm = profile.commuteKm * 2;
  const co2 = round1(CO2_KG_PER_KM.car * dailyKm * (1 - 1 / CARPOOL_OCCUPANTS));
  return action({
    id: "carpool",
    pillar: "alternative",
    title: "On driving days, carpool with two colleagues",
    why: "Sharing a ride splits the same exhaust between three people.",
    impact: co2Saved(
      co2,
      `Cuts your share by about ${co2} kg CO₂ a day`,
      `${CO2_KG_PER_KM.car} kg CO₂/km × ${dailyKm} km a day, shared by ${CARPOOL_OCCUPANTS} people, so your share falls by two thirds.`,
    ),
  });
};

/** Walkers and cyclists: take side streets and park routes. */
export const quietRoute: ActionRule = ({ profile }) => {
  if (profile.commuteMode !== "walk" && profile.commuteMode !== "cycle") return null;
  return action({
    id: "quiet-route",
    pillar: "alternative",
    title: "Choose side streets and park routes",
    why: "PM2.5 drops quickly a few metres away from heavy traffic.",
    impact: exposure(
      asPercent(QUIET_ROUTE_REDUCTION),
      "About {v} less PM2.5 on the route",
      `Roadside studies find PM2.5 a few streets away from heavy traffic about ${asPercent(QUIET_ROUTE_REDUCTION)}% lower than on the main road; this is a mid-range value.`,
    ),
  });
};
