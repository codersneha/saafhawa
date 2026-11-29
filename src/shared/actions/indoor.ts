/**
 * Indoor-air rules: filter the bedroom, keep smog out, and vent the kitchen. Filter and sealing
 * impacts come from the one-room mass-balance model in ../impact.ts.
 */
import {
  INDOOR,
  KITCHEN_VENTILATION_REDUCTION,
  ROOM_VOLUME_M3,
  indoorRatio,
  percentCut,
} from "../impact.js";
import type { Profile } from "../types.js";
import { action, asPercent, exposure, type ActionRule } from "./rule.js";

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** The purifier's CADR if the household gave one, otherwise an entry-level filter's. */
const cadrOf = (profile: Profile): number =>
  profile.hasPurifier && profile.purifierCadr > 0 ? profile.purifierCadr : INDOOR.defaultCadr;

/** Run the purifier in a closed bedroom, or build a DIY filter fan if there is none. */
export const filterBedroom: ActionRule = ({ profile }) => {
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const cadr = cadrOf(profile);
  const without = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  const withFilter = indoorRatio(INDOOR.airChangesClosed, cadr, volume);
  const needed = Math.round(volume * INDOOR.targetFiltrationAch);
  const impact = exposure(
    percentCut(without, withFilter),
    "Indoor PM2.5 in that room about {v} lower",
    `Indoor/outdoor PM2.5 = P·a ÷ (a + k + CADR/V), with penetration P ${INDOOR.penetration}, ${INDOOR.airChangesClosed} air changes an hour (a), deposition k ${INDOOR.deposition}/h, a ${volume} m³ room (V) and CADR ${cadr} m³/h: ${round2(without)} without the filter, ${round2(withFilter)} with it.`,
  );
  if (profile.hasPurifier) {
    return action({
      id: "run-purifier",
      pillar: "indoor",
      title: "Run the purifier in the bedroom with the door shut",
      why: `A ${profile.roomSize} room needs a CADR of about ${needed} m³/h; one closed room gets far cleaner than a whole open house.`,
      impact,
    });
  }
  return action({
    id: "diy-filter",
    pillar: "indoor",
    title: "Make a DIY filter fan for the bedroom",
    why: `Tape a MERV-13 or HEPA-grade filter to a box or table fan; a ${profile.roomSize} room needs about ${needed} m³/h of clean air.`,
    impact,
    cost: "low",
  });
};

/** Keep windows shut and gaps sealed during smog hours. Always applies. */
export const sealWindows: ActionRule = ({ profile }) => {
  const volume = ROOM_VOLUME_M3[profile.roomSize];
  const open = indoorRatio(INDOOR.airChangesOpen, 0, volume);
  const closed = indoorRatio(INDOOR.airChangesClosed, 0, volume);
  return action({
    id: "seal-windows",
    pillar: "indoor",
    title: "Keep windows shut and seal gaps in smog hours",
    why: "Smog seeps in through gaps; a wet towel under the door and tape on loose frames slow it down. No incense or mosquito coils indoors.",
    impact: exposure(
      percentCut(open, closed),
      "About {v} less outdoor PM2.5 seeping in",
      `Same one-room model as the filter: ${INDOOR.airChangesOpen} air changes an hour with windows open (ratio ${round2(open)}) versus ${INDOOR.airChangesClosed} shut and sealed (ratio ${round2(closed)}).`,
    ),
  });
};

/** Vent the kitchen while cooking with gas or electric. Solid fuels get ./home-energy.ts instead. */
export const ventKitchen: ActionRule = ({ profile }) => {
  if (profile.cookingFuel === "biomass" || profile.cookingFuel === "kerosene") return null;
  return action({
    id: "kitchen-exhaust",
    pillar: "indoor",
    title: "Run the chimney or exhaust fan and cover pans",
    why: "Frying and tadka release fine particles; venting at the source stops them spreading through the home.",
    impact: exposure(
      asPercent(KITCHEN_VENTILATION_REDUCTION),
      "About {v} less kitchen PM2.5 while cooking",
      `Kitchen studies with a chimney or exhaust running and lids on pans show roughly ${asPercent(KITCHEN_VENTILATION_REDUCTION)}% lower PM2.5 during cooking; this is a mid-range value.`,
    ),
  });
};
