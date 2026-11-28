import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { InsufficientDataError } from "../../shared/plan.js";
import { errorName } from "../errors.js";
import { UpstreamError } from "../upstream.js";

interface HttpError {
  status: number;
  body: { error: string; issues?: string[] };
}

/** Body-parser error types we translate into client errors. */
const PARSER_ERRORS: Record<string, HttpError> = {
  "entity.too.large": { status: 413, body: { error: "Request too large." } },
  "entity.parse.failed": { status: 400, body: { error: "Malformed JSON." } },
};

/**
 * Translates a thrown value into a safe HTTP response, or null for unexpected errors.
 * Messages never include stack traces or upstream details.
 */
export function toHttpError(error: unknown): HttpError | null {
  if (error instanceof ZodError) {
    return {
      status: 400,
      body: { error: "Some details were invalid.", issues: error.issues.map((i) => i.message) },
    };
  }
  if (error instanceof InsufficientDataError)
    return { status: 503, body: { error: error.message } };
  if (error instanceof UpstreamError) {
    return {
      status: 502,
      body: { error: "The air-quality service is not responding. Please try again shortly." },
    };
  }
  const type = (error as { type?: unknown } | null)?.type;
  return typeof type === "string" ? (PARSER_ERRORS[type] ?? null) : null;
}

/** Express error middleware: known errors map to 4xx/5xx JSON, anything else to a generic 500. */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }
  const known = toHttpError(error);
  if (known) {
    res.status(known.status).json(known.body);
    return;
  }
  console.error("Unexpected error", errorName(error));
  res.status(500).json({ error: "Something went wrong. Please try again." });
}
