/**
 * Safe descriptions of thrown values for the logs.
 */

/**
 * Short description of a thrown value that is safe to log: the error name plus an HTTP status when
 * the error carries one (for example a Gemini 402, 429 or 503). Messages are never logged because
 * they may echo user input.
 */
export function errorName(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  const status = "status" in error ? error.status : undefined;
  return typeof status === "number" ? `${error.name} (HTTP ${status})` : error.name;
}
