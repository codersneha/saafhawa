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

/** Builds the three API handlers around injected data sources and AI client. */
export function createHandlers(deps: AppDeps): ApiHandlers {
  const airCache = new TtlCache<AirReading>(LIMITS.cache.airTtlMs, LIMITS.cache.maxEntries);
  const placeCache = new TtlCache<Place[]>(LIMITS.cache.placesTtlMs, LIMITS.cache.maxEntries);

  const places = wrap(async (req, res) => {
    const { q } = placesQuerySchema.parse(req.query);
    const results = await placeCache.getOrSet(q.toLowerCase(), () => deps.searchPlaces(q));
    res.set("cache-control", "public, max-age=3600").json({ places: results });
  });

  const plan = wrap(async (req, res) => {
    const { place, profile } = planRequestSchema.parse(req.body);
    const key = `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}`;
    const reading = await airCache.getOrSet(key, () =>
      deps.fetchAir(place.latitude, place.longitude),
    );
    const facts = buildFacts(place, reading, profile);
    const { narrative, mode, model } = await generateNarrative(facts, profile, deps.ai);
    const hourly = upcoming(reading.hourly, reading.observedAt, CHART_HOURS).map((p) => ({
      time: p.time,
      pm25: p.pm25 === null ? null : Math.round(p.pm25),
    }));
    const language = mode === "gemini" ? profile.language : "en";
    const body: PlanResponse = { facts, narrative, hourly, ai: { mode, model, language } };
    res.json(body);
  });

  const chat = wrap(async (req, res) => {
    const { messages, context, language } = chatRequestSchema.parse(req.body);
    const question = messages.at(-1)?.text ?? "";
    if (deps.ai) {
      try {
        const { text, model } = await deps.ai.generateText(
          chatInstruction(language, context),
          messages,
        );
        res.json({ reply: cleanText(text), mode: "gemini", model });
        return;
      } catch (error) {
        logger.warn("Chat fell back to built-in answers", { error: errorName(error) });
      }
    }
    res.json({ reply: fallbackChatAnswer(question), mode: "fallback", model: null });
  });

  return { places, plan, chat };
}
