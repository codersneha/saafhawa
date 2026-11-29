/**
 * Enforces the layer rules in CODE_QUALITY.md by parsing every import in src/: the shared engine
 * depends on nothing, the client and server depend only on the engine and themselves, and each
 * platform service (environment, network, storage, console, Gemini SDK) is touched by one module.
 */
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOURCE, failing, type RepoFile } from "./repo";

const IMPORT = /^(?:import|export)\s[^;]*?from\s+"([^"]+)"/gm;

/** The specifiers a file imports or re-exports from. */
function importsOf({ text }: RepoFile): string[] {
  return [...text.matchAll(IMPORT)].map((match) => match[1] ?? "");
}

/** Source files in one layer. */
const layer = (name: string): RepoFile[] => SOURCE.filter((f) => f.path.startsWith(`src/${name}/`));

/** True when the file imports something the predicate rejects. */
const importsAny = (reject: (specifier: string) => boolean) => (file: RepoFile) =>
  importsOf(file).some(reject);

describe("layers", () => {
  it("keeps the shared engine pure: no packages, no client or server code", () => {
    const leavesShared = (file: RepoFile) =>
      importsOf(file).some((specifier) => {
        if (!specifier.startsWith(".")) return true;
        const target = path.posix.join(path.posix.dirname(file.path), specifier);
        return !target.startsWith("src/shared/");
      });
    expect(failing(layer("shared"), leavesShared)).toEqual([]);
  });

  it("never lets the client import server code", () => {
    expect(
      failing(
        layer("client"),
        importsAny((s) => s.includes("/server/")),
      ),
    ).toEqual([]);
  });

  it("never lets the server import client code", () => {
    expect(
      failing(
        layer("server"),
        importsAny((s) => s.includes("/client/")),
      ),
    ).toEqual([]);
  });
});

describe("one module per platform service", () => {
  const users = (pattern: RegExp): string[] => failing(SOURCE, (file) => !pattern.test(file.text));
  const only = (pattern: RegExp): string[] =>
    SOURCE.map((file) => file.path).filter((p) => !users(pattern).includes(p));

  it.each([
    ["environment variables", /process\.env/, ["src/server/config.ts"]],
    ["the console", /\bconsole\./, ["src/server/logger.ts"]],
    ["the Gemini SDK", /@google\/genai/, ["src/server/ai/gemini.ts"]],
    ["the network", /\bfetch\(/, ["src/client/lib/api.ts", "src/server/upstream.ts"]],
    [
      "browser storage",
      /\blocalStorage\./,
      ["src/client/lib/progress.ts", "src/client/lib/storage.ts"],
    ],
  ])("reaches %s only through its adapter", (_name, pattern, expected) => {
    expect(only(pattern)).toEqual(expected);
  });
});
