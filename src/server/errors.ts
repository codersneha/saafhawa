/** Name of an unknown thrown value, safe to log (never includes messages that may hold user data). */
export function errorName(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}
