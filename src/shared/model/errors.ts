/**
 * The error vocabulary of the API: one stable code per kind of failure.
 */

/** Stable codes returned with every API error, so clients can react without parsing messages. */
export const ERROR_CODES = [
  "invalid_input",
  "malformed_json",
  "payload_too_large",
  "unsupported_media_type",
  "cross_site",
  "rate_limited",
  "not_found",
  "upstream_unavailable",
  "insufficient_data",
  "internal",
] as const;

/** One of {@link ERROR_CODES}. */
export type ErrorCode = (typeof ERROR_CODES)[number];
