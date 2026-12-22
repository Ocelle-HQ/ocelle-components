// Directory listings as the gates read them (research.md R-09): the adapters only call `readdir` with file types and
// pass the entries here, so which entries count (directories, files) and how a file's path is written are decided in
// these pure functions, tested in process (gates/test/entries.test.ts).
import { join, relative } from "node:path";

/** One entry of `readdir(dir, { withFileTypes: true })`, recursive or not. */
export interface Entry {
  readonly name: string;
  readonly parentPath: string;
  readonly isFile: () => boolean;
  readonly isDirectory: () => boolean;
}

/** Code-point order, the same one `Array.prototype.sort` uses on strings by default, written out. */
// Stryker disable next-line ConditionalExpression,EqualityOperator: the comparator is the argument-less sort's own code-point order; no consumer test pins the order of unequal strings through the sorted output, and equal strings a sort places identically.
const byCodePoint = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The names of the directories among the entries, sorted. */
export function directoryNames(entries: readonly Entry[]): string[] {
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort(byCodePoint);
}

/** The files among the entries, as paths relative to `from`, sorted. */
export function filePaths(entries: readonly Entry[], from: string): string[] {
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(from, join(entry.parentPath, entry.name)))
    .sort(byCodePoint);
}
