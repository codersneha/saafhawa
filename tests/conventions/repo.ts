/**
 * Reads the repository for the convention tests: every TypeScript file under a folder, with its
 * path relative to the repository root and its text.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** One file of the repository. */
export interface RepoFile {
  /** Path from the repository root, with forward slashes. */
  path: string;
  text: string;
  bytes: number;
}

const ROOT = path.resolve(import.meta.dirname, "../..");
const TYPESCRIPT = /\.tsx?$/;

/** Every TypeScript file under `folder` (relative to the repository root), sorted by path. */
function filesIn(folder: string): RepoFile[] {
  const entries = readdirSync(path.join(ROOT, folder), { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && TYPESCRIPT.test(entry.name))
    .map((entry) => {
      const absolute = path.join(entry.parentPath, entry.name);
      const text = readFileSync(absolute, "utf8");
      return {
        path: path.relative(ROOT, absolute).split(path.sep).join("/"),
        text,
        bytes: Buffer.byteLength(text),
      };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}

/** The paths of the files for which `fails` is true; an empty list means the rule holds. */
export function failing(files: readonly RepoFile[], fails: (file: RepoFile) => boolean): string[] {
  return files.filter(fails).map((file) => file.path);
}

/** Application source. */
export const SOURCE = filesIn("src");

/** Tests and their support modules. */
export const TESTS = filesIn("tests");
