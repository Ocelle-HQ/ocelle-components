// The W1 test-inventory reconciliation (076 tasks T006/T007; contracts/test-classification.md): joins
// specs/076-component-colocation-atomic-design/inventory/test-classification.json against the Vitest
// unit-test plan of the unmigrated tree (gates/bin/test-shards.ts plan) and proves the contract's red
// conditions — an unclassified file, an environment change, an undiscovered row, or an extra scoped plan
// entry outside the mission-added allowlist fails the join; a scheduled scenario body whose target is
// absent from the tree fails it too. Rows scheduled for a wave at or below the gated wave may be judged
// on their co-located target; later-wave and staying rows are judged on their file. Usage:
// node scripts/check-test-inventory.ts <inventory.json> <plan.json> <wave>.
import { existsSync, readFileSync } from "node:fs";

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

const WAVE = /^W([1-9][0-9]*)$/;
// Vitest labels a browser-mode project with its instance name ("elements (chromium)"); the join keys on the config project name.
const INSTANCE_LABEL = / \([^)]*\)$/;

/** The wave number of a "W<n>" label; undefined for "stay" or any other shape. */
function waveNumber(wave: string): number | undefined {
  const match = WAVE.exec(wave);
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/** Returns the human-readable findings of the join; an empty list is a pass. */
export function checkTestInventory(
  inventory: Inventory,
  plan: PlanJson,
  wave: string,
  treeExists: (path: string) => boolean,
): readonly string[] {
  const gated = waveNumber(wave);
  if (gated === undefined) throw new Error(`wave must be a W<n> label, got: ${wave}`);
  for (const row of inventory.rows) {
    if (row.wave !== "stay" && waveNumber(row.wave) === undefined) throw new Error(`row ${row.file} has a malformed wave: ${row.wave}`);
  }
  const scoped = plan.inventory
    .map((entry) => ({ project: entry.project.replace(INSTANCE_LABEL, ""), file: entry.file }))
    .filter((entry) => SCOPED_PROJECTS.includes(entry.project));
  const known = new Set(inventory.rows.flatMap((row) => (row.target === "stay" ? [row.file] : [row.file, row.target])));
  const missionAdded = new Set(inventory.missionAdded);
  const findings: string[] = [];
  for (const row of inventory.rows) {
    const scheduled = row.wave !== "stay" && (waveNumber(row.wave) ?? 0) <= gated;
    if (row.project === "n/a") {
      // Scenario-body rows are reconciled outside the Vitest join: the scheduled target (or the staying
      // file) must exist in the tree, per the move set the row carries.
      const path = scheduled ? row.target : row.file;
      if (!treeExists(path)) {
        findings.push(scheduled
          ? `scenario-target-missing: ${row.file} is scheduled for ${row.wave} but its target ${row.target} is absent from the tree`
          : `scenario-file-missing: ${row.file} is absent from the tree`);
      }
      continue;
    }
    const inPlan = scoped.some((entry) => entry.project === row.project && entry.file === row.file);
    const inTarget = scheduled && row.target !== "stay"
      && scoped.some((entry) => entry.project === row.project && entry.file === row.target);
    if (!inPlan && !inTarget) {
      findings.push(`undiscovered: ${row.file} (project ${row.project}, wave ${row.wave}) is not in the scoped Vitest plan`);
    }
  }
  for (const entry of scoped) {
    if (!known.has(entry.file) && !missionAdded.has(entry.file)) {
      findings.push(`extra-plan-entry: ${entry.project} ${entry.file} matches no inventory row and is not mission-added`);
    }
  }
  return findings;
}

/** CLI: reads the two JSON inputs, runs the join, prints findings; 0 when clean, 1 on findings. */
export function main(argv: readonly string[], deps?: CheckDeps): number {
  const [inventoryPath, planPath, wave] = argv;
  if (inventoryPath === undefined || planPath === undefined || wave === undefined) {
    throw new Error("usage: node scripts/check-test-inventory.ts <inventory.json> <plan.json> <wave>");
  }
  const read = deps?.read ?? ((path: string) => readFileSync(path, "utf8"));
  const exists = deps?.exists ?? existsSync;
  const inventory: Record<string, unknown> = JSON.parse(read(inventoryPath)) as Record<string, unknown>;
  const plan: Record<string, unknown> = JSON.parse(read(planPath)) as Record<string, unknown>;
  if (!Array.isArray(inventory.rows) || !Array.isArray(inventory.missionAdded)) {
    throw new Error(`${inventoryPath} is not a test inventory (missionAdded + rows required)`);
  }
  if (!Array.isArray(plan.inventory)) {
    throw new Error(`${planPath} is not a Vitest plan (inventory + shards required)`);
  }
  const findings = checkTestInventory(inventory as unknown as Inventory, plan as unknown as PlanJson, wave, exists);
  for (const finding of findings) process.stdout.write(`${finding}\n`);
  return findings.length === 0 ? 0 : 1;
}

// Stryker disable next-line all: process boundary, covered by test/node/check-test-inventory.test.ts
if (import.meta.main) process.exitCode = main(process.argv.slice(2));