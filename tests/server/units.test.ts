import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { fallbackChatAnswer, fallbackNarrative } from "../../src/server/ai/fallback";
import { collectNumbers, isGrounded, numbersIn } from "../../src/server/ai/grounding";
import { cleanText } from "../../src/server/ai/narrative";
import { chatInstruction, planInstruction, planUserTurn } from "../../src/server/ai/prompt";
import { TtlCache } from "../../src/server/cache";
import { loadConfig } from "../../src/server/config";
import { searchPlaces } from "../../src/server/data/geocode";
import { fetchAirReading } from "../../src/server/data/open-meteo";
import { UpstreamError, fetchJson } from "../../src/server/upstream";
import { buildFacts } from "../../src/shared/plan";
import { DELHI, FAMILY, buildReading } from "../fixtures";

afterEach(() => vi.unstubAllGlobals());

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("TtlCache", () => {
  it("expires entries and evicts the oldest when full", () => {
    let now = 0;
    const cache = new TtlCache<number>(1000, 2, () => now);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    expect(cache.get("a")).toBeUndefined();
    expect(cache.size).toBe(2);
    now = 2000;
    expect(cache.get("b")).toBeUndefined();
  });

  it("does not cache failures", async () => {
    const cache = new TtlCache<number>(1000, 5);
    await expect(cache.getOrSet("k", () => Promise.reject(new Error("x")))).rejects.toThrow();
    expect(await cache.getOrSet("k", async () => 7)).toBe(7);
    expect(await cache.getOrSet("k", async () => 9)).toBe(7);
  });
});

describe("grounding", () => {
  it("ignores pollutant and filter names", () => {
    expect(numbersIn("PM2.5 and PM10, NO₂, CO₂, an N95 and MERV-13")).toEqual([]);
  });

  it("reads Devanagari digits and thousands separators", () => {
    expect(numbersIn("AQI ३४० and 1,200 m³")).toEqual([340, 1200]);
  });

  it("accepts known numbers within tolerance and small counts, rejects invented ones", () => {
    const allowed = new Set([173, 11.5]);
    expect(isGrounded("PM2.5 is 173, 11.5 times the guideline, for 2 children", allowed)).toBe(
      true,
    );
    expect(isGrounded("This cuts risk by 93%", allowed)).toBe(false);
  });

  it("collects numbers from nested objects and strings", () => {
    const found = collectNumbers({ a: 1, b: ["about 62% less", { c: 4.2 }] });
    expect([...found]).toEqual(expect.arrayContaining([1, 62, 4.2]));
  });

  it("cleanText strips control characters and markdown", () => {
    expect(cleanText("**Hi**\u0007 there")).toBe("Hi there");
  });
});

describe("config", () => {
  it("reads the key and validated model list", () => {
    const c = loadConfig({
      GEMINI_API_KEY: " k ",
      GEMINI_MODELS: "gemini-x, bad model!",
      PORT: "9000",
    });
    expect(c).toMatchObject({ geminiApiKey: "k", geminiModels: ["gemini-x"], port: 9000 });
  });

  it("falls back to safe defaults", () => {
    const c = loadConfig({});
    expect(c.geminiApiKey).toBeNull();
    expect(c.port).toBe(8080);
    expect(c.geminiModels.length).toBeGreaterThan(0);
  });
});

describe("fetchJson", () => {
  const schema = z.object({ ok: z.boolean() });

  it("refuses hosts outside the allow-list and plain HTTP", async () => {
    await expect(fetchJson(new URL("https://evil.example/x"), schema)).rejects.toThrow(
      UpstreamError,
    );
    await expect(fetchJson(new URL("http://api.open-meteo.com/x"), schema)).rejects.toThrow(
      UpstreamError,
    );
  });

  it("maps network errors, bad statuses and bad bodies to UpstreamError", async () => {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("offline")));
    await expect(fetchJson(url, schema)).rejects.toThrow("Could not reach");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({}, 500)));
    await expect(fetchJson(url, schema)).rejects.toThrow("answered 500");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({ ok: "yes" })));
    await expect(fetchJson(url, schema)).rejects.toThrow("unexpected");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({ ok: true })));
    await expect(fetchJson(url, schema)).resolves.toEqual({ ok: true });
  });
});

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

describe("prompts and fallback text", () => {
  const facts = buildFacts(DELHI, buildReading(), FAMILY);

  it("keeps user data inside delimiters and asks for the chosen language", () => {
    expect(planUserTurn(facts, FAMILY)).toMatch(/^<facts>\n\{.*\}\n<\/facts>/s);
    expect(planInstruction("hi")).toContain("Hindi");
    expect(chatInstruction("en")).not.toContain("<air>");
  });

  it("fallback narrative uses only engine numbers", () => {
    const narrative = fallbackNarrative(facts, FAMILY);
    const allowed = collectNumbers([facts, FAMILY]);
    for (const text of [
      narrative.briefing,
      narrative.communityNotice,
      ...Object.values(narrative.dayPlan),
    ]) {
      expect(isGrounded(text, allowed)).toBe(true);
    }
    expect(Object.keys(narrative.why)).toEqual(facts.actions.map((a) => a.id));
  });

  it("built-in chat answers match topics and offer help otherwise", () => {
    expect(fallbackChatAnswer("best purifier?")).toContain("CADR");
    expect(fallbackChatAnswer("can kids play")).toContain("play");
    expect(fallbackChatAnswer("tell me a joke")).toContain("I can help");
  });
});

describe("error mapping", () => {
  it("maps known errors and leaves unknown ones to the generic handler", async () => {
    const { toHttpError } = await import("../../src/server/routes/error-handler");
    expect(toHttpError(new UpstreamError("x"))?.status).toBe(502);
    expect(toHttpError({ type: "entity.too.large" })?.status).toBe(413);
    expect(toHttpError(new Error("boom"))).toBeNull();
    expect(toHttpError(null)).toBeNull();
  });
});

describe("Hindi grounding", () => {
  it("ignores N95 and PM2.5 written in Devanagari", () => {
    expect(numbersIn("बाहर एन95 मास्क पहनें, पीएम2.5 और पीएम 10 ज़्यादा है")).toEqual([]);
  });
});

describe("errorName", () => {
  it("adds the HTTP status when present and never the message", async () => {
    const { errorName } = await import("../../src/server/errors");
    const apiError = Object.assign(new Error("secret text"), { name: "ApiError", status: 402 });
    expect(errorName(apiError)).toBe("ApiError (HTTP 402)");
    expect(errorName(new TypeError("x"))).toBe("TypeError");
    expect(errorName("oops")).toBe("string");
  });
});
