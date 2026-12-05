import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
const [root, base, planPath] = process.argv.slice(2);
const git = (...argv) => execFileSync("git", ["-C", root, ...argv], { encoding: "utf8" }).trimEnd();
const head = git("rev-parse", "HEAD");
assert.equal(git("merge-base", head, base), base);
const at = (path) => import(pathToFileURL(join(root, "gates/lib/mutation", path)));
const { changedFiles, mutateSpecs, scopePathspecs, unusableMutatePaths } = await at("ranges.ts");
const { selectFiles, planShards, countCuts, formatPlan } = await at("shards.ts");
const changed = changedFiles(git("diff", "--unified=0", "--no-color", "--no-ext-diff", base, head, "--", ...scopePathspecs));
assert.deepEqual(unusableMutatePaths(changed), []);
const plan = planShards(changed);
assert.deepEqual(JSON.parse(formatPlan(plan)), JSON.parse(readFileSync(planPath, "utf8")));
const planRows = JSON.parse(readFileSync(planPath, "utf8"));
const lanes = planRows.map(({files}) => {
  const selected = selectFiles(changed, files);
  assert("files" in selected);
  return { selector: files, ranges: mutateSpecs(selected.files).join(",") };
});
const source = ["gates/bin/plants.ts", "gates/lib/affected-manifests.ts", "gates/lib/plant-runner.ts"];
const corpus = ["gates/test/affected-manifests.test.ts", "gates/test/integration/plants.test.ts", "gates/test/plant-runner.test.ts",
  "package.json", "packages/elements/package.json", "packages/tokens/package.json", "packages/styles/package.json", "storybook/package.json"];
const configs = [".node-version","package.json","pnpm-lock.yaml","pnpm-workspace.yaml","stryker.config.json",
  "vitest.config.ts","vitest.mutation.config.ts","tsconfig.json","tsconfig.base.json",".github/workflows/ci.yml",
  ".github/actions/setup/action.yml","gates/bin/mutation.ts","gates/lib/mutation/ranges.ts","gates/lib/mutation/shards.ts","gates/lib/mutation/coverage.ts"];
const blobs = (paths) => Object.fromEntries(paths.map((path) => [path, git("rev-parse", `${head}:${path}`)]));
process.stdout.write(JSON.stringify({
  head, tree:git("rev-parse","HEAD^{tree}"), base, plan:planRows, withinFileCuts:countCuts(plan),
  mixed:lanes[4], nearestNeighbors:[lanes[3],lanes[5]], adjacentManifestBoundary:[lanes[6],lanes[7]],
  allEffectiveLanes:lanes, sourceBlobs:blobs(source), corpusBlobs:blobs(corpus), configBlobs:blobs(configs),
  nativeCorpusReceiptRequired:true, measuredCorpusHere:false
}, null, 2)+"\n");
