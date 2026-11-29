# Design decisions

Short records of the choices that shape the code, and why.

## 1. The engine computes every number; Gemini only explains

**Decision.** AQI, forecast windows, impacts and totals come from pure TypeScript in `src/shared`. Gemini receives those facts and writes text. A grounding check rejects any field containing a number that is not in the facts.
**Why.** The brief asks to "clearly explain the direct impact" of choices. Invented numbers would be worse than none, and deterministic numbers are testable.

## 2. One Express service serves the API and the client

**Decision.** No separate frontend host.
**Why.** One Cloud Run service, one origin, so the CSP can be `'self'` only and there is no CORS surface.

## 3. Open-Meteo (Copernicus CAMS) as the only data source

**Decision.** Air quality, weather and geocoding from Open-Meteo.
**Why.** Free, keyless, covers every Indian location with hourly history and forecast, and includes boundary-layer height for the smog-trap indicator. The limitation (model data, not stations) is stated in the UI and README.

## 4. CPCB AQI computed in the app

**Decision.** Implement CPCB breakpoints and averaging rules rather than using a provider's AQI.
**Why.** Indian families and news use the CPCB scale; Open-Meteo only offers US and European indices.

## 5. Model failover with a time budget, then a labelled fallback

**Decision.** Try a list of Gemini models in order within 25 s; if none answers, serve deterministic text and say so.
**Why.** Free-tier keys hit rate limits and models get retired. The app must never show an error for something it can still answer.

## 6. No database, no accounts

**Decision.** Profile and progress live in the browser's `localStorage`; the server keeps only short-lived caches.
**Why.** Nothing personal to protect on the server, nothing to sign up for, and the privacy story is simple to verify.

## 7. Types derived from `as const` arrays

**Decision.** Each union type is defined once as an array, and the type, Zod schema and form options all read from it.
**Why.** Adding a commute mode or fuel is a one-line change that the compiler then checks everywhere.
