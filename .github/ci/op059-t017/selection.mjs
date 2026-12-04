import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [checkout] = process.argv.slice(2);
assert.equal(process.argv.length, 3);
const pins = JSON.parse(readFileSync(new URL("./pins.json", import.meta.url), "utf8"));
const { base, historical, control, comparison, previousCandidate, source, testBlobs, selector, ranges } = pins;
const { changedFiles, mutateSpecs, scopePathspecs, unusableMutatePaths } = await import(
  pathToFileURL(join(checkout, "gates/lib/mutation/ranges.ts"))
);
const { countCuts, formatPlan, planShards, selectFiles } = await import(
  pathToFileURL(join(checkout, "gates/lib/mutation/shards.ts"))
);
const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { encoding: "utf8" }).trimEnd();
const object = (rev, path) => git("rev-parse", `${rev}:${path}`);

assert.equal(git("rev-parse", "HEAD"), control.head);
assert.equal(git("status", "--porcelain"), "");
assert.equal(git("rev-parse", "HEAD^{tree}"), control.tree);
assert.equal(git("rev-parse", `${historical.head}^{tree}`), historical.tree);
assert.equal(git("merge-base", base, control.head), base);
assert.equal(object(historical.head, source.path), comparison.sourceBlob);
assert.equal(object(comparison.head, source.path), comparison.sourceBlob);
assert.equal(git("rev-parse", `${comparison.head}^{tree}`), comparison.tree);
assert.equal(git("rev-parse", `${previousCandidate.head}^{tree}`), previousCandidate.tree);
assert.equal(git("show", "-s", "--format=%P", previousCandidate.head), comparison.head);
assert.equal(git("show", "-s", "--format=%P", control.head), previousCandidate.head);
assert.equal(git("diff", "--name-only", previousCandidate.head, control.head), source.path);
assert.equal(object(previousCandidate.head, source.path), previousCandidate.sourceBlob);
assert.equal(git("diff", "--name-only", comparison.head, control.head), source.path);
assert.equal(object(control.head, source.path), source.blob);
assert.deepEqual(git("diff", "--name-only", historical.head, comparison.head).split("\n"), [
  ...Object.keys(testBlobs),
  "ops/059-affected-plants-selection/reviews/phase-1/operator-round-7.md",
  "ops/059-affected-plants-selection/reviews/phase-1/round-7-hosted-plan.md",
  "ops/059-affected-plants-selection/reviews/phase-1/round-7-manifest-witnesses.md",
  "ops/059-affected-plants-selection/tasks.md",
]);
for (const [file, blob] of Object.entries(testBlobs)) {
  assert.equal(object(control.head, file), blob);
}
const configs = [
  "pnpm-lock.yaml", "package.json", "pnpm-workspace.yaml", "stryker.config.json",
  "vitest.mutation.config.ts", "tsconfig.json", ".github/workflows/ci.yml",
  ".github/actions/setup/action.yml", "gates/bin/mutation.ts",
  "gates/lib/mutation/ranges.ts", "gates/lib/mutation/shards.ts",
];
const configBlobs = Object.fromEntries(configs.map((file) => {
  const blob = object(control.head, file);
  assert.equal(blob, object(historical.head, file));
  assert.equal(blob, object(comparison.head, file));
  assert.equal(blob, object(previousCandidate.head, file));
  return [file, blob];
}));
const diff = execFileSync("git", [
  "-C", checkout, "diff", "--unified=0", "--no-color", "--no-ext-diff",
  base, control.head, "--", ...scopePathspecs,
], { encoding: "utf8" });
const changed = changedFiles(diff);
assert.deepEqual(unusableMutatePaths(changed), []);
const selected = selectFiles(changed, selector);
assert("files" in selected);
assert.equal(mutateSpecs(selected.files).join(","), ranges);
const shards = planShards(changed);
const plan = JSON.parse(formatPlan(shards));
assert.equal(shards.length, 8);
assert.equal(countCuts(shards), 7);
assert.equal(plan.filter(({ files }) => files === selector).length, 1);

process.stdout.write(JSON.stringify({
  head: control.head, tree: control.tree, base, source, testBlobs, configBlobs, selector,
  ranges, plan, withinFileCuts: countCuts(shards),
}, null, 2) + "\n");
