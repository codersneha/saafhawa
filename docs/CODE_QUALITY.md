# Code quality

Every rule below is enforced by a tool in `npm run verify` and in CI, not just written down. A change that breaks one fails the build.

## Gates

| Gate                    | Tool                                                                            | Rule                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Format                  | Prettier                                                                        | One format, checked in CI (`format:check`).                                                                                                                                                                                                            |
| Lint                    | ESLint 9 + typescript-eslint **strictTypeChecked** and **stylisticTypeChecked** | Type-aware: no unsafe `any`, no floating or misused promises, no unnecessary conditions or assertions, exhaustive `switch`, explicit return types on every exported function, template literals restricted to strings and numbers. 0 warnings allowed. |
| Size budgets            | ESLint core                                                                     | Cyclomatic complexity ≤ 10, functions ≤ 80 lines, files ≤ 250 lines, ≤ 4 parameters, nesting ≤ 3, callbacks nested ≤ 3, no nested ternaries, `===` only, no parameter reassignment.                                                                    |
| React and accessibility | eslint-plugin-react-hooks, eslint-plugin-jsx-a11y (strict)                      | Hook rules and WCAG checks on every component.                                                                                                                                                                                                         |
| Logging                 | ESLint `no-console`                                                             | Only `src/server/logger.ts` may write to the console.                                                                                                                                                                                                  |
| Dead code               | Knip                                                                            | No unused files, exports, types or dependencies.                                                                                                                                                                                                       |
| Duplication             | jscpd                                                                           | 0 copy-pasted blocks in `src/` (threshold 0).                                                                                                                                                                                                          |
| Types                   | TypeScript 6 `strict` + `noUncheckedIndexedAccess` + `verbatimModuleSyntax`     | Client and server projects checked separately.                                                                                                                                                                                                         |
| Tests                   | Vitest + coverage-v8                                                            | Lines, statements and functions ≥ 95%, branches ≥ 85%.                                                                                                                                                                                                 |
| Security                | CodeQL (security-extended), `npm audit`, Dependabot                             | Every push, plus a weekly scan.                                                                                                                                                                                                                        |

## Structure

```
src/shared   pure domain logic, no I/O: CPCB AQI, forecast windows, impact model, action rules, plan
src/server   HTTP, validation, data clients, Gemini layer, logging, limits
src/client   React components and small hooks; no business rules
tests        mirrors src/ one file per module, plus fixtures
```

- **One direction of dependency.** `client` and `server` import from `shared`; `shared` imports nothing from either. The engine can be tested without a network or a browser.
- **Types come from data.** Every union type (commute modes, fuels, pollutants, error codes) is derived from an `as const` array, so the TypeScript type, the Zod validator and the UI options can never drift apart.
- **No casts at the edges.** Untrusted data (request bodies, Open-Meteo replies, Gemini JSON, API replies in the browser, `localStorage`) is narrowed by Zod schemas or type guards before use. The only remaining assertion lives in `entriesOf`, with a comment explaining why it is safe.
- **One home for every number.** Impact constants live in `src/shared/impact.ts` with their sources; operational limits (body size, rate limits, timeouts, cache lifetimes) live in `src/server/limits.ts`.
- **Dependency injection.** `createApp` takes its data sources and AI client as arguments, so every route is tested offline with fakes.
- **Errors have codes.** Every API error is `{ error, code }` with a code from `ERROR_CODES`. Messages are safe to show; stack traces and upstream details never leave the server. 5xx responses are logged with the request id from `x-request-id`.

## Conventions

- Every exported function has a JSDoc comment saying what it does and, where useful, its parameters and errors.
- Names say what a value is (`pm25Avg24h`, `airTtlMs`), with units in the name when there is a unit.
- Components are small and do one job; logic that is not rendering moves to a hook in `src/client/lib/` (`usePlan`, `usePlaceSearch`, `useDoneLog`).
- Pure functions return new values; nothing mutates its arguments.
