import { z } from "zod";
import type { AirReading, HourPoint } from "../../shared/types.js";
import { fetchJson } from "../upstream.js";

const nullableNumbers = z.array(z.number().nullable());
const POLLUTANTS = "pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi";

const airSchema = z.object({
  timezone: z.string(),
  current: z.object({
    time: z.string(),
    pm2_5: z.number().nullable(),
    pm10: z.number().nullable(),
    nitrogen_dioxide: z.number().nullable(),
    ozone: z.number().nullable(),
    sulphur_dioxide: z.number().nullable(),
    carbon_monoxide: z.number().nullable(),
    us_aqi: z.number().nullable(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    pm2_5: nullableNumbers,
    pm10: nullableNumbers,
    nitrogen_dioxide: nullableNumbers,
    ozone: nullableNumbers,
    sulphur_dioxide: nullableNumbers,
    carbon_monoxide: nullableNumbers,
    us_aqi: nullableNumbers,
  }),
});

const weatherSchema = z.object({
  hourly: z.object({
    time: z.array(z.string()),
    wind_speed_10m: nullableNumbers,
    boundary_layer_height: nullableNumbers.optional(),
  }),
});

type AirJson = z.infer<typeof airSchema>;
type WeatherJson = z.infer<typeof weatherSchema>;

export const OPEN_METEO_SOURCE: AirReading["source"] = {
  name: "Open-Meteo Air Quality (Copernicus CAMS model)",
  url: "https://open-meteo.com/en/docs/air-quality-api",
  kind: "modelled",
};

function buildUrl(base: string, latitude: number, longitude: number, params: object): URL {
  const url = new URL(base);
  url.search = new URLSearchParams({
    latitude: latitude.toFixed(3),
    longitude: longitude.toFixed(3),
    timezone: "auto",
    past_days: "1",
    forecast_days: "2",
    ...params,
  }).toString();
  return url;
}

/** Joins the air and weather series on their shared local timestamps. */
export function mergeSeries(air: AirJson, weather: WeatherJson): HourPoint[] {
  const weatherIndex = new Map(weather.hourly.time.map((t, i) => [t, i]));
  const at = (list: (number | null)[] | undefined, i: number | undefined): number | null =>
    i === undefined || !list ? null : (list[i] ?? null);
  return air.hourly.time.map((time, i) => {
    const w = weatherIndex.get(time);
    return {
      time,
      pm25: at(air.hourly.pm2_5, i),
      pm10: at(air.hourly.pm10, i),
      no2: at(air.hourly.nitrogen_dioxide, i),
      o3: at(air.hourly.ozone, i),
      so2: at(air.hourly.sulphur_dioxide, i),
      co: at(air.hourly.carbon_monoxide, i),
      usAqi: at(air.hourly.us_aqi, i),
      windKmh: at(weather.hourly.wind_speed_10m, w),
      boundaryLayerM: at(weather.hourly.boundary_layer_height, w),
    };
  });
}

/**
 * Fetches live and forecast air quality plus dispersion weather for a point.
 * Both requests run in parallel; a weather failure only disables the smog-trap indicator.
 */
export async function fetchAirReading(latitude: number, longitude: number): Promise<AirReading> {
  const airUrl = buildUrl(
    "https://air-quality-api.open-meteo.com/v1/air-quality",
    latitude,
    longitude,
    {
      current: POLLUTANTS,
      hourly: POLLUTANTS,
    },
  );
  const weatherUrl = buildUrl("https://api.open-meteo.com/v1/forecast", latitude, longitude, {
    hourly: "wind_speed_10m,boundary_layer_height",
  });
  const [air, weather] = await Promise.all([
    fetchJson(airUrl, airSchema),
    fetchJson(weatherUrl, weatherSchema).catch(() => ({
      hourly: { time: [], wind_speed_10m: [] },
    })),
  ]);
  const c = air.current;
  return {
    source: OPEN_METEO_SOURCE,
    observedAt: c.time,
    timezone: air.timezone,
    current: {
      pm25: c.pm2_5,
      pm10: c.pm10,
      no2: c.nitrogen_dioxide,
      o3: c.ozone,
      so2: c.sulphur_dioxide,
      co: c.carbon_monoxide,
      usAqi: c.us_aqi,
    },
    hourly: mergeSeries(air, weather),
  };
}
