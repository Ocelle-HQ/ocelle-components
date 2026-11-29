// The release-workflow gate's rules (030 FR-026; research.md R-13; contracts/release-workflow.md § release-workflow
// gate) on the texts of release.yml, release-dry-run.yml, ci.yml and the release-prepare action. Scaffold of 030
// phase 3: the exported signatures, no rule yet; the verdict is "not implemented" (exit 2).
import type { GateResult } from "./findings.ts";

export const releasePath = ".github/workflows/release.yml";
export const dryRunPath = ".github/workflows/release-dry-run.yml";
export const ciPath = ".github/workflows/ci.yml";
export const actionPath = ".github/actions/release-prepare/action.yml";

/** The rules, in the contract's order. Scaffold: empty. */
export const workflowRules: readonly string[] = [];

/** The texts the gate reads; undefined: the file is missing. `others`: every other workflow of .github/workflows/. */
export interface WorkflowTexts {
  readonly release?: string | undefined;
  readonly dryRun?: string | undefined;
  readonly ci?: string | undefined;
  readonly action?: string | undefined;
  readonly others?: readonly { readonly path: string; readonly text: string }[];
}

/** Scaffold: the arguments are not read yet. */
function unread(...values: readonly unknown[]): number {
  return values.length;
}

export function releaseWorkflowVerdict(texts: WorkflowTexts): GateResult {
  unread(texts);
  return { exit: 2, cause: "release-workflow: could not run: not implemented" };
}
