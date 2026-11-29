/**
 * Builds the Express app: middleware order, API routes, static client and the 404 and error
 * handlers.
 */
import express, { type Express } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { LIMITS } from "./limits.js";
import {
  limiter,
  permissionsPolicy,
  requestId,
  requireJson,
  sameSiteOnly,
  securityHeaders,
  sendError,
} from "./middleware.js";
import { errorHandler } from "./routes/error-handler.js";
import { createHandlers, type AppDeps } from "./routes/handlers.js";

/** Serves the built client: fingerprinted assets cached for a year, every other path gets the app. */
function serveClient(app: Express, staticDir: string): void {
  app.use(
    "/assets",
    express.static(path.join(staticDir, "assets"), {
      maxAge: LIMITS.assetMaxAgeMs,
      immutable: true,
    }),
  );
  app.use(express.static(staticDir, { index: "index.html", maxAge: 0 }));
  app.get(/^\/(?!api).*/, (_req, res) => {
    res.sendFile(path.join(staticDir, "index.html"));
  });
}

/**
 * Builds the Express app. Data sources and the AI client are injected so tests can run offline.
 * @param deps - Air data, geocoding and optional Gemini client.
 * @param staticDir - Built client folder to serve in production.
 */
export function createApp(deps: AppDeps, staticDir?: string): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(requestId, securityHeaders, permissionsPolicy);

  const { places, plan, chat } = createHandlers(deps);
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, ai: deps.ai ? "gemini" : "fallback" });
  });
  app.use(
    "/api",
    sameSiteOnly,
    limiter(LIMITS.rateLimit.general),
    express.json({ limit: LIMITS.bodySize }),
  );
  app.get("/api/places", places);
  app.post("/api/plan", requireJson, limiter(LIMITS.rateLimit.ai), plan);
  app.post("/api/chat", requireJson, limiter(LIMITS.rateLimit.ai), chat);
  app.use("/api", (_req, res) => {
    sendError(res, 404, { code: "not_found", error: "Not found." });
  });

  if (staticDir && existsSync(staticDir)) serveClient(app, staticDir);
  app.use(errorHandler);
  return app;
}
