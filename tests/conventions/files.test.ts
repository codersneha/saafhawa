/**
 * Holds every file to the conventions in CODE_QUALITY.md: an opening comment that says what the
 * file is for, a doc comment on every exported declaration, and a size that reads in one sitting.
 * Line, function and complexity limits are enforced separately by eslint.config.js.
 */
import { describe, expect, it } from "vitest";
import { SOURCE, TESTS, failing, type RepoFile } from "./repo";

const DECLARATION =
  /^export (?:default )?(?:async )?(?:const|let|function|class|interface|type|enum)\b/;
const MAX_SOURCE_BYTES = 6000;
const MAX_TEST_BYTES = 12000;

/** True unless the file opens (after an optional Vitest environment line) with a doc comment. */
function lacksHeader({ text }: RepoFile): boolean {
  const body = text.replace(/^\/\/ @vitest-environment \w+\n/, "");
  return !body.startsWith("/**\n");
}

/** True when an exported declaration has no doc comment ending on the line above it. */
function hasUndocumentedExport({ text }: RepoFile): boolean {
  const lines = text.split("\n");
  return lines.some(
    (line, index) => DECLARATION.test(line) && !(lines[index - 1] ?? "").trim().endsWith("*/"),
  );
}

describe("file conventions", () => {
  it("finds the whole tree, not an empty listing", () => {
    expect(SOURCE.length).toBeGreaterThan(50);
    expect(TESTS.length).toBeGreaterThan(25);
  });

  it("opens every source and test file with a comment saying what it is for", () => {
    expect(failing([...SOURCE, ...TESTS], lacksHeader)).toEqual([]);
  });

  it("documents every exported declaration in the source and the test support modules", () => {
    const support = TESTS.filter((file) => !file.path.includes(".test."));
    expect(failing([...SOURCE, ...support], hasUndocumentedExport)).toEqual([]);
  });

  it(`keeps every source module under ${MAX_SOURCE_BYTES} bytes`, () => {
    expect(failing(SOURCE, (file) => file.bytes > MAX_SOURCE_BYTES)).toEqual([]);
  });

  it(`keeps every test file under ${MAX_TEST_BYTES} bytes`, () => {
    expect(failing(TESTS, (file) => file.bytes > MAX_TEST_BYTES)).toEqual([]);
  });

  it("leaves no TODO, FIXME or XXX markers in the source", () => {
    expect(failing(SOURCE, (file) => /\b(?:TODO|FIXME|XXX)\b/.test(file.text))).toEqual([]);
  });
});
