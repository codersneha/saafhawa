# Testing

```bash
npm test               # all tests
npm run test:coverage  # with coverage gates (CI fails below them)
npm run verify         # format, lint, Knip, jscpd, types, coverage, build
```

**142 Vitest tests in 29 files.** The `tests/` tree mirrors `src/`, one test file per module, so
the test for `src/shared/cpcb.ts` is `tests/shared/cpcb.test.ts`. Everything runs offline: the
network, Gemini and the clock are replaced by fakes or fixtures.

## Coverage

Gates in [vitest.config.ts](vitest.config.ts): lines, statements and functions ≥ 95%, branches ≥ 85%.
Current: about 98% of lines and 89% of branches.

## What is tested

| Area                   | Files                                                                                                                                                                   | What they prove                                                                                                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CPCB AQI               | [tests/shared/cpcb.test.ts](tests/shared/cpcb.test.ts)                                                                                                                  | Linear interpolation inside each band, the 500 cap, averaging only inside the window, the half-data rule, the dominant pollutant, CO unit conversion, fallback to current values                      |
| Forecast               | [tests/shared/forecast.test.ts](tests/shared/forecast.test.ts)                                                                                                          | Cleanest and dirtiest daytime hours in the next 24 h, 12-hour time labels, smog-trap high and low risk, missing data                                                                                  |
| Impact and plan        | [tests/shared/impact.test.ts](tests/shared/impact.test.ts), [plan.test.ts](tests/shared/plan.test.ts), [advisory.test.ts](tests/shared/advisory.test.ts)                | Indoor/outdoor ratio, percent cut, car-swap savings, facts for typical households, insufficient-data error, sensitive-member advice                                                                   |
| Action rules           | [tests/shared/actions/registry.test.ts](tests/shared/actions/registry.test.ts)                                                                                          | Rule order, a worked basis on every action, a new rule runs without other changes, the "keep it up" credit                                                                                            |
| HTTP API               | [tests/server/app.test.ts](tests/server/app.test.ts), [middleware.test.ts](tests/server/middleware.test.ts)                                                             | Every route and error code, strict validation, India-only coordinates, body cap, same-site check, JSON-only bodies, rate limits, headers, static files                                                |
| Error mapping and logs | [routes/error-handler.test.ts](tests/server/routes/error-handler.test.ts), [errors.test.ts](tests/server/errors.test.ts), [logger.test.ts](tests/server/logger.test.ts) | Each error type gets the right status and code; logs carry error names, never messages                                                                                                                |
| Data clients           | [data/open-meteo.test.ts](tests/server/data/open-meteo.test.ts), [upstream.test.ts](tests/server/upstream.test.ts), [cache.test.ts](tests/server/cache.test.ts)         | Air and weather merged on timestamps, air data kept when weather fails, Indian places only, host allow-list and HTTPS only, network and status errors, cache expiry, eviction and failures not cached |
| Gemini layer           | [ai/gemini.test.ts](tests/server/ai/gemini.test.ts), [ai/grounding.test.ts](tests/server/ai/grounding.test.ts), [ai/fallback.test.ts](tests/server/ai/fallback.test.ts) | Failover to the next model, chat roles mapped, invented numbers rejected (Devanagari digits included), fallback narrative cites only engine numbers, user data kept inside prompt delimiters          |
| React app              | [tests/client/App.test.tsx](tests/client/App.test.tsx) and [components/](tests/client/components/)                                                                      | Full flow in jsdom: form, plan, results, errors, chat, copy and share, keyboard combobox, geolocation; an **axe-core** audit of the rendered page                                                     |
| Browser logic          | [tests/client/lib/](tests/client/lib/)                                                                                                                                  | API replies checked by shape, the server's message shown, saved data validated field by field, done tracker and streak, combobox keys                                                                 |
| Conventions            | [tests/conventions/](tests/conventions/)                                                                                                                                | File headers, documented exports, file sizes, layer boundaries and one module per platform service (see [CODE_QUALITY.md](CODE_QUALITY.md))                                                           |

## Test data

[tests/fixtures.ts](tests/fixtures.ts) holds a fixed "now", New Delhi, a synthetic 48-hour winter
smog day (dirty nights, cleaner afternoon) and two households: a car-commuting family and a senior
with asthma who takes the metro. Fixed data keeps every number in the tests reproducible.
