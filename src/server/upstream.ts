/**
 * The only way the server calls another host: an allowlist, a timeout, and Zod validation of the
 * response.
 */
import type { z } from "zod";
import { LIMITS } from "./limits.js";

/** Hosts the server is allowed to call. Anything else is refused before a request is made. */
const ALLOWED_HOSTS = new Set([
  "air-quality-api.open-meteo.com",
  "api.open-meteo.com",
  "geocoding-api.open-meteo.com",
]);

/** A third-party data service failed or answered with unusable data. */
export class UpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UpstreamError";
  }
}

/**
 * Fetches JSON from an allow-listed HTTPS host with a timeout, no redirects and schema validation.
 * @param url - Target URL.
 * @param schema - Zod schema the response must satisfy.
 * @throws {UpstreamError} On a disallowed host, network failure, bad status or invalid body.
 */
export async function fetchJson<T>(url: URL, schema: z.ZodType<T>): Promise<T> {
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    throw new UpstreamError(`Host not allowed: ${url.hostname}`);
  }
  let response: Response;
  try {
    response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(LIMITS.upstream.timeoutMs),
      headers: { accept: "application/json" },
    });
  } catch {
    throw new UpstreamError(`Could not reach ${url.hostname}`);
  }
  if (!response.ok) throw new UpstreamError(`${url.hostname} answered ${response.status}`);
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new UpstreamError(`${url.hostname} sent an unexpected response`);
  return parsed.data;
}
