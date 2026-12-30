// The W1 test-inventory reconciliation (076 tasks T006/T007; contracts/test-classification.md): joins
// specs/076-component-colocation-atomic-design/inventory/test-classification.json against the Vitest
// unit-test plan of the unmigrated tree (gates/bin/test-shards.ts plan) and proves the contract's red
// conditions — an unclassified file, an environment change, an undiscovered row, or an extra scoped plan
// entry outside the mission-added allowlist fails the join; a scheduled scenario body whose target is
// absent from the tree fails it too. Rows scheduled for a wave at or below the gated wave may be judged
// on their co-located target; later-wave and staying rows are judged on their file. Usage:
// node scripts/check-test-inventory.ts <inventory.json> <plan.json> <wave>.
export interface Rewrite {
  readonly spec: string;
  readonly resolvesTo: string;
  readonly kind: string;
}

export interface InventoryRow {
  readonly file: string;
  readonly owner: string;
  readonly project: string;
  readonly environment: string;
  readonly target: string;
  readonly suffix: string;
  readonly wave: string;
  readonly rewrites?: readonly Rewrite[];
  readonly srcImports?: readonly string[];
}

export interface Inventory {
  readonly missionAdded: readonly string[];
  readonly rows: readonly InventoryRow[];
}

export interface PlanEntry {
  readonly project: string;
  readonly file: string;
}

export interface PlanJson {
  readonly revision: string;
  readonly inventory: readonly PlanEntry[];
  readonly shards: readonly (readonly PlanEntry[])[];
}

export interface CheckDeps {
  readonly read?: (path: string) => string;
  readonly exists?: (path: string) => boolean;
}

/** The six Vitest projects the inventory classifies (research.md R-06); scenario rows carry project "n/a". */
export const SCOPED_PROJECTS: readonly string[] = [
  "elements",
  "elements-touch",
  "elements-node",
  "elements-build",
  "elements-browser",
  "elements-browser-file",
];

/** Returns the human-readable findings of the join; an empty list is a pass. */
export function checkTestInventory(
  _inventory: Inventory,
  _plan: PlanJson,
  _wave: string,
  _treeExists: (path: string) => boolean,
): readonly string[] {
  return ["not implemented"];
}

/** CLI: reads the two JSON inputs, runs the join, prints findings; 0 when clean, 1 on findings. */
export function main(_argv: readonly string[], _deps?: CheckDeps): number {
  return 2;
}

// Stryker disable next-line all: process boundary, covered by test/node/check-test-inventory.test.ts
if (import.meta.main) process.exitCode = main(process.argv.slice(2));