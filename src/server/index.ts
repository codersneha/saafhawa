/**
 * Server entry point: reads config, creates the Gemini client when a key is set, wires the real
 * data sources into the app and starts listening.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGeminiClient } from "./ai/gemini.js";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { searchPlaces } from "./data/geocode.js";
import { fetchAirReading } from "./data/open-meteo.js";
import { logger } from "./logger.js";

// Load a local .env file when present (Cloud Run passes real environment variables instead).
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the process environment.
}

const config = loadConfig();
const here = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(here, "../../client");
const ai = config.geminiApiKey
  ? createGeminiClient(config.geminiApiKey, config.geminiModels)
  : null;

createApp({ fetchAir: fetchAirReading, searchPlaces, ai }, staticDir).listen(config.port, () => {
  logger.info("SaafHawa listening", { port: config.port, ai: ai ? "gemini" : "fallback" });
});
