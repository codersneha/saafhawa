/**
 * Combobox keyboard behaviour: arrows wrap around, Enter needs an active option, Escape closes.
 */
import { describe, expect, it } from "vitest";
import { comboboxCommand } from "../../../src/client/lib/combobox";

describe("comboboxCommand", () => {
  it("moves down and up, wrapping at both ends", () => {
    expect(comboboxCommand("ArrowDown", -1, 3)).toEqual({ kind: "move", index: 0 });
    expect(comboboxCommand("ArrowDown", 2, 3)).toEqual({ kind: "move", index: 0 });
    expect(comboboxCommand("ArrowUp", 0, 3)).toEqual({ kind: "move", index: 2 });
  });

  it("chooses only when an option is active", () => {
    expect(comboboxCommand("Enter", 1, 3)).toEqual({ kind: "choose", index: 1 });
    expect(comboboxCommand("Enter", -1, 3)).toBeNull();
  });

  it("closes on Escape and ignores other keys or an empty list", () => {
    expect(comboboxCommand("Escape", 0, 3)).toEqual({ kind: "close" });
    expect(comboboxCommand("a", 0, 3)).toBeNull();
    expect(comboboxCommand("ArrowDown", -1, 0)).toBeNull();
  });
});
