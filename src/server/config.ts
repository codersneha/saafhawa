/**
 * The only module that reads environment variables. Secrets never leave the server.
 */
export interface Config {
  port: number;
  geminiApiKey: string | null;
  geminiModels: string[];
  isProduction: boolean;
}

/**
 * Tried in order. The fast "lite" model goes first so plans arrive in a few seconds; larger models
 * are backups when it is busy (overloaded models answer 503 within a second).
 */
const DEFAULT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.1-flash-lite",
];
const DEFAULT_PORT = 8080;

/** Trimmed value, or null when the variable is missing or blank. */
function nonEmpty(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/**
 * Reads configuration from an environment map.
 * @param env - Usually `process.env`; injectable for tests.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const models = (env.GEMINI_MODELS ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter((m) => /^[a-z0-9.-]{3,60}$/.test(m));
  const port = Number(env.PORT);
  return {
    port: Number.isInteger(port) && port > 0 ? port : DEFAULT_PORT,
    geminiApiKey: nonEmpty(env.GEMINI_API_KEY),
    geminiModels: models.length > 0 ? models : DEFAULT_MODELS,
    isProduction: env.NODE_ENV === "production",
  };
}
