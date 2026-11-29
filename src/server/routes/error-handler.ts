/**
 * Maps any thrown value to an HTTP status and error code. Stack traces and messages from unknown
 * errors never reach the client.
 */
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { InsufficientDataError } from "../../shared/plan.js";
import { isRecord } from "../../shared/records.js";
import type { ErrorCode } from "../../shared/types.js";
import { errorName } from "../errors.js";
import { logger } from "../logger.js";
import { UpstreamError } from "../upstream.js";

interface HttpError {
  status: number;
  body: { error: string; code: ErrorCode; issues?: string[] };
}

const httpError = (status: number, code: ErrorCode, error: string): HttpError => ({
  status,
  body: { error, code },
});

/** Body-parser error types we translate into client errors. */
const PARSER_ERRORS: Readonly<Record<string, HttpError>> = {
  "entity.too.large": httpError(413, "payload_too_large", "Request too large."),
  "entity.parse.failed": httpError(400, "malformed_json", "Malformed JSON."),
};

const UPSTREAM_MESSAGE = "The air-quality service is not responding. Please try again shortly.";
const INTERNAL_MESSAGE = "Something went wrong. Please try again.";

/**
 * Translates a thrown value into a safe HTTP response, or null for unexpected errors.
 * Messages never include stack traces or upstream details.
 */
export function toHttpError(error: unknown): HttpError | null {
  if (error instanceof ZodError) {
    const issues = error.issues.map((i) => i.message);
    return {
      status: 400,
      body: { error: "Some details were invalid.", code: "invalid_input", issues },
    };
  }
  if (error instanceof InsufficientDataError) {
    return httpError(503, "insufficient_data", error.message);
  }
  if (error instanceof UpstreamError)
    return httpError(502, "upstream_unavailable", UPSTREAM_MESSAGE);
  const type = isRecord(error) ? error.type : undefined;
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
  const known = toHttpError(error) ?? httpError(500, "internal", INTERNAL_MESSAGE);
  if (known.status >= 500) {
    const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : null;
    logger.error("Request failed", { status: known.status, error: errorName(error), requestId });
  }
  res.status(known.status).json(known.body);
}
