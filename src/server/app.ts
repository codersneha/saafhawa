import express, { type Express, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { existsSync } from "node:fs";
import path from "node:path";
import { errorHandler } from "./routes/error-handler.js";
import { createHandlers, type AppDeps } from "./routes/handlers.js";

const BODY_LIMIT = "16kb";
const MINUTE_MS = 60_000;
const GENERAL_LIMIT_PER_MIN = 120;
const AI_LIMIT_PER_MIN = 15;
const ASSET_MAX_AGE_S = 31_536_000;

/** Rejects requests sent from other websites so they cannot spend this app's Gemini quota. */
const sameSiteOnly: RequestHandler = (req, res, next) => {
  if (req.get("sec-fetch-site") === "cross-site") {
    res.status(403).json({ error: "Cross-site requests are not allowed." });
    return;
  }
  next();
};

const requireJson: RequestHandler = (req, res, next) => {
  if (!req.is("application/json")) {
    res.status(415).json({ error: "Send JSON." });
    return;
  }
  next();
};

function limiter(limit: number): RequestHandler {
  return rateLimit({
    windowMs: MINUTE_MS,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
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
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use((_req, res, next) => {
    res.set("permissions-policy", "geolocation=(self), camera=(), microphone=()");
    next();
  });

  const { places, plan, chat } = createHandlers(deps);
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, ai: deps.ai ? "gemini" : "fallback" });
  });
  app.use(
    "/api",
    sameSiteOnly,
    limiter(GENERAL_LIMIT_PER_MIN),
    express.json({ limit: BODY_LIMIT }),
  );
  app.get("/api/places", places);
  app.post("/api/plan", requireJson, limiter(AI_LIMIT_PER_MIN), plan);
  app.post("/api/chat", requireJson, limiter(AI_LIMIT_PER_MIN), chat);
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  if (staticDir && existsSync(staticDir)) {
    app.use(
      "/assets",
      express.static(path.join(staticDir, "assets"), {
        maxAge: ASSET_MAX_AGE_S * 1000,
        immutable: true,
      }),
    );
    app.use(express.static(staticDir, { index: "index.html", maxAge: 0 }));
    app.get(/^\/(?!api).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, "index.html"));
    });
  }
  app.use(errorHandler);
  return app;
}
