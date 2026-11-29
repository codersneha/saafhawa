/** Small typed helpers for plain objects, so call sites need no casts. */

/** True for non-null, non-array objects. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** `Object.entries` that keeps the key union of a record such as `Record<CommuteMode, string>`. */
export function entriesOf<K extends string, V>(record: Readonly<Record<K, V>>): [K, V][] {
  // Object.entries widens keys to string; the record's own type guarantees they are K.
  return Object.entries(record) as [K, V][];
}
