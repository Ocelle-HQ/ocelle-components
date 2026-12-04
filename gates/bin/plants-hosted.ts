import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { main, parseArgs } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { receiveHostedPlants } from "../lib/plants-hosted-transfer.ts";
import { verifyHostedPlants } from "../lib/plants-hosted-verdict.ts";

/** Run the staged Plants tooling through its normal process boundary. */
export async function run(argv: readonly string[], io: Io): Promise<number> {
  const { root, args } = parseArgs(argv, io.cwd);
  const [operation, option, path] = args;
  const receive = operation === "receive" && option === "--request";
  const verify = operation === "verify" && option === "--evidence";
  if ((!receive && !verify) || !path || args.length !== 3) {
    io.err("usage: plants-hosted receive --request <file> | verify --evidence <file> [--root <dir>]");
    return 2;
  }
  const input: unknown = JSON.parse(await readFile(resolve(io.cwd, path), "utf8"));
  if (receive) {
    const outcome = await receiveHostedPlants(root, input, process.stdin);
    io.out(JSON.stringify(outcome.evidence));
    return outcome.exit;
  }
  const verdict = await verifyHostedPlants(root, input);
  io.out(JSON.stringify(verdict));
  return verdict.exit;
}

if (import.meta.main) await main(run);
