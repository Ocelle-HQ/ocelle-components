// The install check's process boundary (030 FR-030 to FR-034; contracts/install-check.md). Scaffold: the exported
// signatures only; the behaviour arrives with phase 4's green commit.
import type { BrowserReport, Ports } from "../lib/install-check.ts";
import { main } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";

/** Marks the scaffold's parameters as read. */
function unread(...values: readonly unknown[]): number {
  return values.length;
}

export function browserCheck(root: string, assets: readonly string[]): Promise<BrowserReport> {
  unread(root, assets);
  return Promise.reject(new Error("not implemented"));
}

export function realPorts(registry: string): Ports {
  unread(registry);
  throw new Error("not implemented");
}

export function run(argv: readonly string[], io: Io): Promise<number> {
  unread(argv, io);
  return Promise.reject(new Error("not implemented"));
}

if (import.meta.main) await main(run);
