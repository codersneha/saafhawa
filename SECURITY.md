# Security

## Reporting

Please report vulnerabilities privately through GitHub Security Advisories on this repository rather than a public issue.

## Threat model and controls

| Threat                       | Control                                                                                                                                                                                                                     | Where                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Leaked API key               | The Gemini key is read only in `src/server/config.ts` and used only on the server. The browser never calls Gemini. `.env` is git-ignored.                                                                                   | `config.ts`, `ai/gemini.ts`                   |
| Malicious or oversized input | Every body and query is validated with strict Zod schemas (`.strict()` rejects unknown keys); text fields allow letters, digits and light punctuation only; places must fall inside India; JSON bodies are capped at 16 KB. | `schemas.ts`, `app.ts`                        |
| Prompt injection             | System rules and user data are sent separately. Data is JSON inside `<facts>` / `<air>` delimiters and the model is told to treat it as inert. Chat context holds only validated numbers and an enum.                       | `ai/prompt.ts`                                |
| Hallucinated numbers         | Every number in Gemini's text must match a number the engine computed (±2%). Fields that fail are replaced with deterministic text. Gemini output is also schema-validated and stripped of control characters and markdown. | `ai/grounding.ts`, `ai/narrative.ts`          |
| SSRF / data exfiltration     | Outbound calls go only to three allow-listed Open-Meteo hosts, over HTTPS, with an 8 s timeout and redirects refused.                                                                                                       | `upstream.ts`                                 |
| Quota abuse                  | Per-IP rate limits (120 API calls/min overall, 15/min for AI routes); cross-site browser requests are rejected with `Sec-Fetch-Site`.                                                                                       | `app.ts`                                      |
| XSS / clickjacking           | Helmet with a strict CSP (`default-src 'self'`, no inline scripts, `frame-ancestors 'none'`), `nosniff`, `Referrer-Policy`, a `Permissions-Policy` that only allows geolocation. React escapes all rendered text.           | `app.ts`                                      |
| Information leakage          | `X-Powered-By` disabled; errors return generic messages; logs record error names only, never request content.                                                                                                               | `routes/handlers.ts`, `errors.ts`             |
| Privacy                      | No database, no cookies, no accounts. The household profile stays in the browser's localStorage. Device coordinates are rounded to 2 decimals (~1 km) before leaving the browser.                                           | `client/lib/storage.ts`, `LocationPicker.tsx` |
| Container                    | Multi-stage image, production dependencies only, runs as the non-root `node` user.                                                                                                                                          | `Dockerfile`                                  |
| Dependencies                 | `npm audit --omit=dev` runs in CI; currently 0 known vulnerabilities.                                                                                                                                                       | `.github/workflows/ci.yml`                    |
