/**
 * Place search through the Open-Meteo geocoding API, limited to India and validated with Zod.
 */
import { z } from "zod";
import type { Place } from "../../shared/types.js";
import { fetchJson } from "../upstream.js";

const resultSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country_code: z.string().optional(),
        admin1: z.string().optional(),
        admin2: z.string().optional(),
      }),
    )
    .optional(),
});

const MAX_RESULTS = 6;

/**
 * Searches Indian cities, towns and localities by name.
 * @param query - Already validated search text.
 */
export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: query,
    count: String(MAX_RESULTS),
    countryCode: "IN",
    language: "en",
    format: "json",
  }).toString();
  const { results = [] } = await fetchJson(url, resultSchema);
  return results
    .filter((r) => !r.country_code || r.country_code === "IN")
    .map((r) => ({
      name: r.name,
      region: [r.admin2, r.admin1].filter(Boolean).join(", "),
      latitude: r.latitude,
      longitude: r.longitude,
    }));
}
