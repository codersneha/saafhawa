/**
 * Open-Meteo adapters: response validation and mapping with fetch mocked.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { searchPlaces } from "../../../src/server/data/geocode";
import { fetchAirReading } from "../../../src/server/data/open-meteo";

afterEach(() => vi.unstubAllGlobals());

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("Open-Meteo clients", () => {
  const series = (value: number) => [value, value];
  const air = {
    timezone: "Asia/Kolkata",
    current: {
      time: "2026-11-28T08:00",
      pm2_5: 150,
      pm10: 200,
      nitrogen_dioxide: 40,
      ozone: 30,
      sulphur_dioxide: 10,
      carbon_monoxide: 900,
      us_aqi: 200,
    },
    hourly: {
      time: ["2026-11-28T07:00", "2026-11-28T08:00"],
      pm2_5: series(150),
      pm10: series(200),
      nitrogen_dioxide: series(40),
      ozone: series(30),
      sulphur_dioxide: series(10),
      carbon_monoxide: series(900),
      us_aqi: series(200),
    },
  };

  it("merges air and weather series on timestamps", async () => {
    const weather = {
      hourly: { time: ["2026-11-28T08:00"], wind_speed_10m: [5], boundary_layer_height: [300] },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: URL) => jsonResponse(url.hostname.startsWith("air") ? air : weather)),
    );
    const reading = await fetchAirReading(28.6, 77.2);
    expect(reading.current.pm25).toBe(150);
    expect(reading.hourly[0]?.windKmh).toBeNull();
    expect(reading.hourly[1]).toMatchObject({ windKmh: 5, boundaryLayerM: 300, co: 900 });
  });

  it("still returns air data when the weather call fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: URL) =>
        url.hostname.startsWith("air") ? jsonResponse(air) : jsonResponse({}, 503),
      ),
    );
    const reading = await fetchAirReading(28.6, 77.2);
    expect(reading.hourly.every((p) => p.windKmh === null)).toBe(true);
  });

  it("maps geocoding results to Indian places", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          results: [
            {
              name: "Noida",
              latitude: 28.58,
              longitude: 77.33,
              country_code: "IN",
              admin1: "Uttar Pradesh",
            },
            { name: "Noida", latitude: 1, longitude: 1, country_code: "XX" },
          ],
        }),
      ),
    );
    expect(await searchPlaces("Noida")).toEqual([
      { name: "Noida", region: "Uttar Pradesh", latitude: 28.58, longitude: 77.33 },
    ]);
  });
});
