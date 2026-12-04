import { main } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";

/** Run the staged Plants tooling through its normal process boundary. */
export async function run(_argv: readonly string[], _io: Io): Promise<number> {
  return 2;
}

if (import.meta.main) await main(run);
