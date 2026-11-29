# Architecture

```
Browser (React 19, no UI framework)
  ├─ City search (combobox) ── GET /api/places ──► Open-Meteo Geocoding (India only)
  ├─ Household form (saved in localStorage only)
  └─ "Get my plan" ─────────── POST /api/plan
                                  │ Helmet CSP · same-site check · rate limit · 16 KB cap · Zod
                                  ├─ Air data (10-min cache) ──► Open-Meteo Air Quality + Weather (parallel)
                                  ├─ Engine (pure, shared/) ── CPCB AQI · windows · smog trap · actions · totals
                                  ├─ Gemini (JSON schema, model failover, 30-min cache)
                                  │     └─ number grounding: any invented number → deterministic text
                                  └─ Response: facts + narrative + 24-h chart + AI mode
  Chat ─────────────────────── POST /api/chat ──► Gemini (on-topic rules, screen context) or built-in answers
```

## Principles

1. **The engine owns the numbers; Gemini owns the words.** `src/shared` is pure TypeScript with no I/O, so every number is unit-tested.
2. **Always works.** No key, quota exhausted, timeout or bad JSON → a clearly labelled deterministic plan. Weather failure only hides the smog-trap line.
3. **Dependency injection.** `createApp({ fetchAir, searchPlaces, ai })` lets the tests run the whole HTTP stack offline.
4. **One container.** Express serves the API and the built client, so Cloud Run needs one service and the CSP can be `'self'` only.

## Folder map

| Path                                 | Responsibility                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------ |
| `src/shared/model/`                  | Domain types and allowed-value lists: household, air, plan, error codes              |
| `src/shared/actions/`                | Action rules by pillar and the registry that runs them in order                      |
| `src/shared/`                        | CPCB AQI, forecast analysis, impact constants, dose model, advisory, plan assembly   |
| `src/server/app.ts`                  | Composes middleware, routes and static hosting                                       |
| `src/server/middleware.ts`           | Request ids, CSP and security headers, same-site check, JSON-only, rate limits       |
| `src/server/limits.ts`               | Every operational limit: body size, rate limits, timeouts, cache lifetimes           |
| `src/server/logger.ts`               | One-line JSON logs with Cloud Logging severity; the only console writer              |
| `src/server/routes/error-handler.ts` | Maps errors to `{ error, code }` responses; logs 5xx with the request id             |
| `src/server/routes/handlers.ts`      | One handler factory each for places, plan and chat                                   |
| `src/server/data/`                   | Open-Meteo air quality, weather and geocoding clients                                |
| `src/server/ai/`                     | Gemini client, prompts, grounding, narrative merge, fallback text                    |
| `src/server/upstream.ts`             | Allow-listed, time-limited, validated fetch                                          |
| `src/client/components/`             | Plan form and its sections (`profile/`), results, actions with their maths, progress |
| `src/client/lib/`                    | API client and type guards, validated storage, hooks, combobox keys, done-today log  |
| `tests/`                             | Unit, API, component and accessibility tests                                         |
