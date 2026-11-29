/**
 * API route handlers for places, plan and chat. Each validates input, calls the engine and
 * responds; none holds business logic.
 */
import type { Request, RequestHandler, Response } from "express";
import { upcoming } from "../../shared/forecast.js";
import { buildFacts } from "../../shared/plan.js";
import type { AirReading, Place, PlanResponse } from "../../shared/types.js";
import { fallbackChatAnswer } from "../ai/fallback.js";
import type { AiClient } from "../ai/gemini.js";
import { cleanText, generateNarrative } from "../ai/narrative.js";
import { chatInstruction } from "../ai/prompt.js";
import { TtlCache } from "../cache.js";
import { errorName } from "../errors.js";
import { LIMITS } from "../limits.js";
import { logger } from "../logger.js";
import { chatRequestSchema, placesQuerySchema, planRequestSchema } from "../schemas.js";

/** External dependencies, injected so the HTTP layer can be tested offline. */
export interface AppDeps {
  fetchAir: (latitude: number, longitude: number) => Promise<AirReading>;
  searchPlaces: (query: string) => Promise<Place[]>;
  ai: AiClient | null;
}

const CHART_HOURS = 24;

type Async = (req: Request, res: Response) => Promise<void>;

/** Passes a rejected promise from an async handler to Express's error handler. */
const wrap =
  (handler: Async): RequestHandler =>
  (req, res, next) => {
    handler(req, res).catch(next);
  };

/** The three JSON endpoints. */
export interface ApiHandlers {
  places: RequestHandler;
  plan: RequestHandler;
  chat: RequestHandler;
}

/** The next day of PM2.5 for the chart, rounded to whole µg/m³. */
function chartSeries(reading: AirReading): PlanResponse["hourly"] {
  return upcoming(reading.hourly, reading.observedAt, CHART_HOURS).map((p) => ({
    time: p.time,
    pm25: p.pm25 === null ? null : Math.round(p.pm25),
  }));
}

/** `GET /api/places`: place search, cached per query. */
function placesHandler(deps: AppDeps): RequestHandler {
  const cache = new TtlCache<Place[]>(LIMITS.cache.placesTtlMs, LIMITS.cache.maxEntries);
  return wrap(async (req, res) => {
    const { q } = placesQuerySchema.parse(req.query);
    const results = await cache.getOrSet(q.toLowerCase(), () => deps.searchPlaces(q));
    res.set("cache-control", "public, max-age=3600").json({ places: results });
  });
}

/** `POST /api/plan`: reading (cached per ~1 km cell), engine facts, then the narrative. */
function planHandler(deps: AppDeps): RequestHandler {
  const cache = new TtlCache<AirReading>(LIMITS.cache.airTtlMs, LIMITS.cache.maxEntries);
  return wrap(async (req, res) => {
    const { place, profile } = planRequestSchema.parse(req.body);
    const key = `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}`;
    const reading = await cache.getOrSet(key, () => deps.fetchAir(place.latitude, place.longitude));
    const facts = buildFacts(place, reading, profile);
    const { narrative, mode, model } = await generateNarrative(facts, profile, deps.ai);
    const language = mode === "gemini" ? profile.language : "en";
    const body: PlanResponse = {
      facts,
      narrative,
      hourly: chartSeries(reading),
      ai: { mode, model, language },
    };
    res.json(body);
  });
}

/** `POST /api/chat`: Gemini with the reading as context, or the built-in answers. */
function chatHandler(deps: AppDeps): RequestHandler {
  return wrap(async (req, res) => {
    const { messages, context, language } = chatRequestSchema.parse(req.body);
    if (deps.ai) {
      try {
        const instruction = chatInstruction(language, context);
        const { text, model } = await deps.ai.generateText(instruction, messages);
        res.json({ reply: cleanText(text), mode: "gemini", model });
        return;
      } catch (error) {
        logger.warn("Chat fell back to built-in answers", { error: errorName(error) });
      }
    }
    const question = messages.at(-1)?.text ?? "";
    res.json({ reply: fallbackChatAnswer(question), mode: "fallback", model: null });
  });
}

/** Builds the three API handlers around injected data sources and AI client. */
export function createHandlers(deps: AppDeps): ApiHandlers {
  return { places: placesHandler(deps), plan: planHandler(deps), chat: chatHandler(deps) };
}
