/**
 * Every operational limit of the server in one place: request size, rate limits, timeouts and
 * cache lifetimes. Changing a number here changes behaviour everywhere it applies.
 */

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;

/** Operational limits, grouped by concern. */
export const LIMITS = {
  /** Largest JSON body accepted by any endpoint. */
  bodySize: "16kb",
  rateLimit: {
    windowMs: MINUTE_MS,
    /** Requests per IP per window across the whole API. */
    general: 120,
    /** Requests per IP per window for the endpoints that may call Gemini. */
    ai: 15,
  },
  upstream: {
    /** Open-Meteo request timeout. */
    timeoutMs: 8 * SECOND_MS,
  },
  gemini: {
    /** Time allowed for one model attempt. */
    modelTimeoutMs: 12 * SECOND_MS,
    /** Total time one request may spend across all models before using the fallback. */
    totalBudgetMs: 25 * SECOND_MS,
    /** Below this much remaining time another model attempt is not worth starting. */
    minAttemptMs: 2 * SECOND_MS,
    /** Generous cap: thinking models spend part of the budget before writing the JSON. */
    maxOutputTokens: 8192,
    temperature: 0.4,
  },
  cache: {
    /** Air readings per ~1 km cell; CAMS updates hourly, so 10 minutes stays fresh. */
    airTtlMs: 10 * MINUTE_MS,
    /** Place names change rarely. */
    placesTtlMs: 24 * HOUR_MS,
    /** Gemini answers for the same facts and household. */
    narrativeTtlMs: 30 * MINUTE_MS,
    /** Most entries any one cache keeps before evicting the oldest. */
    maxEntries: 500,
    narrativeMaxEntries: 200,
  },
  /** Browsers may cache fingerprinted assets for a year. */
  assetMaxAgeMs: 365 * 24 * HOUR_MS,
} as const;
