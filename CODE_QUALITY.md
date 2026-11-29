# Code Quality

How the code is organised, the rules it is held to, and where each rule is enforced. Everything on
this page is checked by `npm run verify`, which CI runs on every push. A change that breaks a rule
fails the build.

## Layers

`src/shared` is a pure engine with no I/O. The client and the server depend on it and never on each
other. [tests/conventions/layers.test.ts](tests/conventions/layers.test.ts) parses every import in
`src/` and fails on a violation.

| Layer              | Holds                                                                        | May import                                                 |
| ------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `src/shared/model` | Domain types and allowed-value lists (household, air, plan, error codes)     | nothing                                                    |
| `src/shared`       | CPCB AQI, forecast windows, impact constants, dose model, action rules, plan | `src/shared` only; no packages, no client or server code   |
| `src/server`       | HTTP, validation, data clients, Gemini layer, logging, limits                | `src/shared`, Node and server packages; never `src/client` |
| `src/client`       | React components and small hooks                                             | `src/shared`, React; never `src/server`                    |

Each platform service is reached through exactly one module, which the same test checks:

| Service               | Only in                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Environment variables | [src/server/config.ts](src/server/config.ts)                                                                        |
| Console               | [src/server/logger.ts](src/server/logger.ts)                                                                        |
| Gemini SDK            | [src/server/ai/gemini.ts](src/server/ai/gemini.ts)                                                                  |
| Network               | [src/server/upstream.ts](src/server/upstream.ts) (server), [src/client/lib/api.ts](src/client/lib/api.ts) (browser) |
| Browser storage       | [src/client/lib/storage.ts](src/client/lib/storage.ts), [src/client/lib/progress.ts](src/client/lib/progress.ts)    |

## SOLID, with the files that apply each principle

| Principle                 | How it is applied                                                                                                                                                                             | Files                                                                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Single responsibility** | Every file opens with a comment naming its one job. Action rules are grouped by pillar, form sections each have a file, and each endpoint has its own handler factory                         | [src/shared/actions/](src/shared/actions/), [src/client/components/profile/](src/client/components/profile/), [routes/handlers.ts](src/server/routes/handlers.ts)     |
| **Open/closed**           | A new recommendation is one `ActionRule` function plus one entry in the registry; `buildActions` does not change. A test runs a rule the registry has never seen                              | [actions/registry.ts](src/shared/actions/registry.ts), [actions/rule.ts](src/shared/actions/rule.ts), [registry.test.ts](tests/shared/actions/registry.test.ts)       |
| **Liskov substitution**   | The live Gemini client and the test fakes both implement `AiClient`; the app runs unchanged with either, or with none (deterministic fallback)                                                | [ai/gemini.ts](src/server/ai/gemini.ts), [ai/narrative.ts](src/server/ai/narrative.ts), [tests/server/app.test.ts](tests/server/app.test.ts)                          |
| **Interface segregation** | Components receive only the fields they render (`Pick<…>` props); hooks return narrow state objects (`PlanState`, `ChatState`, `DoneTracker`); form sections get `profile` and a typed setter | [AirSnapshot.tsx](src/client/components/AirSnapshot.tsx), [lib/usePlan.ts](src/client/lib/usePlan.ts), [profile/section.ts](src/client/components/profile/section.ts) |
| **Dependency inversion**  | `createApp` receives its data sources and AI client (`AppDeps`); only [src/server/index.ts](src/server/index.ts) wires the real ones. Every route is tested offline with fakes                | [app.ts](src/server/app.ts), [routes/handlers.ts](src/server/routes/handlers.ts), [index.ts](src/server/index.ts)                                                     |

## Limits enforced by lint

From [eslint.config.js](eslint.config.js), with zero warnings allowed and inline `eslint-disable`
comments switched off (`noInlineConfig`), so every exception is visible in the config file.

| Rule                                  | Limit                                                                                        |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `complexity`                          | 8                                                                                            |
| `max-lines-per-function`              | 40 lines (60 for React components, whose JSX is long but flat), blanks and comments excluded |
| `max-lines`                           | 150 lines per file, blanks and comments excluded                                             |
| `max-params`                          | 3 (4 only for Express's error handler, which Express recognises by its arity)                |
| `max-depth`, `max-nested-callbacks`   | 3                                                                                            |
| `consistent-type-assertions`          | no `as` casts in application code (only `as const`)                                          |
| typescript-eslint `strictTypeChecked` | no unsafe `any`, no floating promises, no unnecessary conditions, exhaustive `switch`        |
| `explicit-module-boundary-types`      | every exported function declares its return type                                             |
| `no-console`                          | only [src/server/logger.ts](src/server/logger.ts)                                            |
| `no-warning-comments`                 | no TODO, FIXME, XXX or HACK                                                                  |
| `jsx-a11y` strict, `react-hooks`      | accessibility and hook rules on every component                                              |

TypeScript runs with `strict`, `noUncheckedIndexedAccess` and `verbatimModuleSyntax`
([tsconfig.json](tsconfig.json)); the client and server projects are checked separately.

## Conventions enforced by tests

[tests/conventions/files.test.ts](tests/conventions/files.test.ts) reads the repository and fails
unless:

- every source and test file opens with a `/** … */` comment saying what it is for;
- every exported declaration in `src/` and in the test support modules has a doc comment;
- every source module is under 6,000 bytes and every test file under 12,000 bytes;
- no TODO, FIXME or XXX marker is left in the source.

## Other gates

| Gate        | Tool                            | Rule                                               |
| ----------- | ------------------------------- | -------------------------------------------------- |
| Format      | Prettier                        | One format, checked by `format:check`              |
| Dead code   | Knip                            | No unused files, exports, types or dependencies    |
| Duplication | jscpd                           | 0 copy-pasted blocks in `src/`                     |
| Coverage    | Vitest + coverage-v8            | Lines, statements, functions ≥ 95%; branches ≥ 85% |
| Security    | CodeQL, `npm audit`, Dependabot | Every push, plus a weekly CodeQL scan              |

## One source of truth

- **Allowed values.** Commute modes, fuels, pollutants, CPCB categories and error codes are `as const`
  arrays in [src/shared/model/](src/shared/model/). The TypeScript unions, the Zod schemas in
  [src/server/schemas.ts](src/server/schemas.ts), the form's options and the browser's storage
  validation all read the same arrays.
- **Profile limits.** `PROFILE_LIMITS` bounds both the form inputs and the API schema.
- **Impact constants.** Every number behind an impact lives in [src/shared/impact.ts](src/shared/impact.ts)
  with its source; see [docs/IMPACT_MODEL.md](docs/IMPACT_MODEL.md).
- **Operational limits.** Body size, rate limits, timeouts and cache lifetimes live in
  [src/server/limits.ts](src/server/limits.ts).

## Untrusted data is narrowed, never cast

Request bodies and Open-Meteo replies are parsed with Zod; Gemini's JSON is schema-constrained and
re-validated; API replies in the browser go through type guards in
[src/client/lib/guards.ts](src/client/lib/guards.ts); saved `localStorage` data is rebuilt field by
field in [src/client/lib/storage.ts](src/client/lib/storage.ts). There are no type assertions in
`src/`.

## Errors

Every API error is `{ error, code }` with a code from `ERROR_CODES`, and every response carries an
`x-request-id`. Messages are safe to show; stack traces and upstream details never leave the server.
5xx responses are logged as one-line JSON with the request id
([routes/error-handler.ts](src/server/routes/error-handler.ts)).

## Design decisions

The reasoning behind the main choices is in [docs/DECISIONS.md](docs/DECISIONS.md).
