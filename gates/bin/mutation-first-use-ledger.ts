import { readFileSync } from "node:fs";

interface Totals {
  readonly jobs: number;
  readonly initialRuns: number;
  readonly initialMs: number;
  readonly jobMs: number;
  readonly wallMs: number;
}

type Report =
  | { readonly matched: false; readonly reason: string }
  | { readonly matched: true; readonly standard: Totals; readonly candidate: Totals; readonly supportsSavings: boolean };

export function accountFirstUse(...inputs: readonly unknown[]): Report {
  return { matched: false, reason: inputs.length === 2 ? "unimplemented" : "usage" };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

if (import.meta.main) {
  try {
    const [plan, observations] = process.argv.slice(2);
    if (plan === undefined || observations === undefined || process.argv.length !== 4) {
      throw new Error("usage: mutation-first-use-ledger <plan.json> <observations.json>");
    }
    const result = accountFirstUse(readJson(plan), readJson(observations));
    console.log(JSON.stringify(result));
    process.exitCode = result.matched ? 0 : 2;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
