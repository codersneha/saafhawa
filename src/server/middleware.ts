/**
 * Cross-cutting HTTP middleware: request IDs, security headers, same-site check, JSON-only
 * bodies, rate limits and the error shape.
 */
import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import type { ErrorCode } from "../shared/types.js";
import { LIMITS } from "./limits.js";

/** Sends a JSON error with a stable machine-readable code and a message safe to show users. */
export function sendError(
  res: Parameters<RequestHandler>[1],
  status: number,
  body: { code: ErrorCode; error: string },
): void {
  res.status(status).json({ error: body.error, code: body.code });
}

/** Gives every request an id, echoed in `x-request-id` and attached to error logs. */
export const requestId: RequestHandler = (_req, res, next) => {
  const id = randomUUID();
  res.locals.requestId = id;
  res.set("x-request-id", id);
  next();
};

/** Strict Content-Security-Policy and the other Helmet headers; only this origin may run code. */
export const securityHeaders: RequestHandler = helmet({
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
});

/** Allows geolocation for this origin only and turns off camera and microphone. */
export const permissionsPolicy: RequestHandler = (_req, res, next) => {
  res.set("permissions-policy", "geolocation=(self), camera=(), microphone=()");
  next();
};

/** Rejects requests sent from other websites so they cannot spend this app's Gemini quota. */
export const sameSiteOnly: RequestHandler = (req, res, next) => {
  if (req.get("sec-fetch-site") === "cross-site") {
    sendError(res, 403, { code: "cross_site", error: "Cross-site requests are not allowed." });
    return;
  }
  next();
};

/** Accepts only JSON bodies on POST endpoints. */
export const requireJson: RequestHandler = (req, res, next) => {
  if (!req.is("application/json")) {
    sendError(res, 415, { code: "unsupported_media_type", error: "Send JSON." });
    return;
  }
  next();
};

/** Per-IP rate limit over a one-minute window, answered with the API's error shape. */
export function limiter(limit: number): RequestHandler {
  return rateLimit({
    windowMs: LIMITS.rateLimit.windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, 429, {
        code: "rate_limited",
        error: "Too many requests. Please wait a minute and try again.",
      });
    },
  });
}
