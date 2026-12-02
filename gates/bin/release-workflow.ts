// The release-workflow gate (030 FR-026; research.md R-13; contracts/release-workflow.md § release-workflow gate): reads
// .github/workflows/release.yml, release-dry-run.yml, ci.yml, .github/actions/release-prepare/action.yml and the other
// workflows of .github/workflows/ under `--root`, and prints the verdict of gates/lib/release-workflow-rules.ts. No
// network, no write. Every line here is the process boundary, run by gates/test/integration/release-workflow.test.ts
// and the plants of gates/plants/release-workflow/.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { main, parseArgs } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { emit } from "../lib/findings.ts";
import { actionPath, ciPath, dryRunPath, releasePath, releaseWorkflowVerdict } from "../lib/release-workflow-rules.ts";

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
const workflowsDir = ".github/workflows";

/** A file's text under the root, or undefined when it cannot be read. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 2 with file-missing for a root without release.yml"
async function read(root: string, path: string): Promise<string | undefined> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 2 with file-missing for a root without release.yml"
  return readFile(join(root, path), "utf8").catch(() => undefined);
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
export async function run(argv: readonly string[], io: Io): Promise<number> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  const { root, args } = parseArgs(argv, io.cwd);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 2 with file-missing for a root without release.yml"
  if (args.length > 0) throw new Error(`unknown argument ${String(args[0])}`);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  const own = new Set([releasePath, dryRunPath, ciPath]);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  const listed = await readdir(join(root, workflowsDir)).catch(() => [] as string[]);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  const paths = listed.filter((name) => /\.ya?ml$/.test(name)).map((name) => `${workflowsDir}/${name}`).filter((path) => !own.has(path)).sort();
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  const others = await Promise.all(paths.map(async (path) => ({ path, text: (await read(root, path)) ?? "" })));
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  const texts = { release: await read(root, releasePath), dryRun: await read(root, dryRunPath), ci: await read(root, ciPath), action: await read(root, actionPath), others };
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
  return emit(releaseWorkflowVerdict(texts), io.out, io.err);
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-workflow.test.ts "exits 0 on the repository's release workflows, naming the files and the rules"
if (import.meta.main) await main(run);
