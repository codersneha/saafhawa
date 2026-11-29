# Contributing

## Setup

```bash
npm ci
cp .env.example .env   # optional: GEMINI_API_KEY
npm run dev            # API on :8080, web on :5173
```

Node 22 (see `.nvmrc`).

## Before you push

```bash
npm run verify
```

This runs format check, type-aware lint, Knip, jscpd, type checks, tests with coverage gates and the build, the same as CI. The standards behind each gate are in [CODE_QUALITY.md](CODE_QUALITY.md).

## Where things go

- A new recommendation → an `ActionRule` in `src/shared/actions/` plus one entry in `registry.ts`, with a test.
- A new number → `src/shared/impact.ts` with its source (pure, with a unit test in `tests/shared`).
- Every new file opens with a `/** … */` comment saying what it is for, and every export has a doc comment; `tests/conventions/` checks both.
- A new limit, timeout or cache lifetime → `src/server/limits.ts`.
- A new endpoint → a handler factory in `src/server/routes/handlers.ts`, Zod schema in `src/server/schemas.ts`, test in `tests/server/app.test.ts`.
- A new screen element → a small component in `src/client/components`, logic in a hook in `src/client/lib`, and an axe check through `tests/client/App.test.tsx`.

## Commits

Small commits with a message that says what changed and why. Never commit `.env` or keys.
