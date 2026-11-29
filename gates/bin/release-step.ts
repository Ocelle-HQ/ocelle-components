// `release-step` (030 FR-020 to FR-025; research.md R-10; contracts/release-workflow.md § release-step): the release
// workflows' steps, with their logic in gates/lib/release-steps.ts. Scaffold of 030 phase 3: no subcommand is wired
// yet; every run exits 2 ("not implemented").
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
