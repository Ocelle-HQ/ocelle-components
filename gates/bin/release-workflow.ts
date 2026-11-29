// The release-workflow gate (030 FR-026; research.md R-13; contracts/release-workflow.md § release-workflow gate).
// Scaffold of 030 phase 3: it reads nothing yet; every run exits 2 ("not implemented").
import { main } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";

/** Scaffold: the arguments are not read yet. */
function unread(...values: readonly unknown[]): number {
  return values.length;
}

export function run(argv: readonly string[], io: Io): Promise<number> {
  unread(argv, io);
  return Promise.reject(new Error("not implemented"));
}

if (import.meta.main) await main(run);
