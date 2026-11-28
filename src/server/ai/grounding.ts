/**
 * Number grounding: the language model may only repeat numbers the engine computed.
 * Any text that contains another number is rejected and replaced by deterministic text.
 */

/** Names that contain digits but are not measurements. */
const NON_MEASUREMENT_TOKENS =
  /PM\s?2[.,]5|PM\s?10|PM₂\.₅|PM₁₀|NO₂|NO2|O₃|O3|SO₂|SO2|CO₂|CO2|N95|N99|KN95|MERV[\s-]?1[0-9]|H1[34]|(?:एन|पीएम|सीओ|एनओ|एसओ)\s?-?[0-9०-९]+(?:\.[0-9०-९]+)?/giu;
const DEVANAGARI_ZERO = 0x0966;
/** Small counts (people, steps, hours on a clock) are always allowed. */
const ALWAYS_ALLOWED_MAX = 12;
const RELATIVE_TOLERANCE = 0.02;
/** "24 hours" appears in averaging explanations. */
const HOURS_PER_DAY = 24;

function normaliseDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_ZERO));
}

/** Extracts the numbers mentioned in a piece of text, ignoring pollutant and filter names. */
export function numbersIn(text: string): number[] {
  const cleaned = normaliseDigits(text).replace(NON_MEASUREMENT_TOKENS, " ");
  return (cleaned.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")));
}

/** Recursively collects every number in a value, including numbers written inside strings. */
export function collectNumbers(value: unknown, into: Set<number> = new Set()): Set<number> {
  if (typeof value === "number" && Number.isFinite(value)) into.add(value);
  else if (typeof value === "string") numbersIn(value).forEach((n) => into.add(n));
  else if (Array.isArray(value)) value.forEach((v) => collectNumbers(v, into));
  else if (value && typeof value === "object")
    Object.values(value).forEach((v) => collectNumbers(v, into));
  return into;
}

/**
 * True when every number in `text` matches an allowed number (±2% or rounding to a whole number).
 * @param text - Model output.
 * @param allowed - Numbers taken from the engine's facts and the user's profile.
 */
export function isGrounded(text: string, allowed: ReadonlySet<number>): boolean {
  return numbersIn(text).every((n) => {
    if (Number.isInteger(n) && (n <= ALWAYS_ALLOWED_MAX || n === HOURS_PER_DAY)) return true;
    for (const a of allowed) {
      if (Math.abs(n - a) <= Math.max(Math.abs(a) * RELATIVE_TOLERANCE, 0.5)) return true;
    }
    return false;
  });
}
