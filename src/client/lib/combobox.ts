/**
 * Keyboard behaviour of the place combobox (ARIA 1.2 pattern) as a pure function, so it can be
 * tested without a browser: arrows move and wrap, Enter chooses the active option, Escape closes.
 */

/** What a key press should do to an open listbox, or null when the key is not handled. */
export type ComboboxCommand =
  { kind: "move"; index: number } | { kind: "choose"; index: number } | { kind: "close" };

const STEP: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

/**
 * Maps a key to a listbox command.
 * @param key - `KeyboardEvent.key`.
 * @param active - Index of the highlighted option, or -1 for none.
 * @param count - Number of options shown.
 */
export function comboboxCommand(
  key: string,
  active: number,
  count: number,
): ComboboxCommand | null {
  if (count === 0) return null;
  const step = STEP[key];
  if (step !== undefined) return { kind: "move", index: (active + step + count) % count };
  if (key === "Enter" && active >= 0) return { kind: "choose", index: active };
  if (key === "Escape") return { kind: "close" };
  return null;
}
