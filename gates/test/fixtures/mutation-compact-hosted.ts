import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { changedFiles, mutateSpecs } from "../../lib/mutation/ranges.ts";
import { selectFiles } from "../../lib/mutation/shards.ts";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "../integration/workspace.ts";

const repository = "Ocelle-HQ/ocelle-components";
const prHead = "a".repeat(40);
const prBase = "b".repeat(40);
const merge = "c".repeat(40);
const runId = 987;
const prNumber = 46;
const workflow = ".github/workflows/mutation-compact-shadow.yml";
const runtime = "fixture runner";
const elements = "packages/elements/src/";
const testFiles = "packages/elements/test/";
const designs = {
  canvas: [
    { selector: "ocelle-workflow-canvas.ts:511-540", coveredBy: [{ file: testFiles + "workflow-canvas.touch.test.ts",
      name: "pans in every direction, zooms both ways and fits from single native taps" }] },
    { selector: "workflow-canvas-viewport.ts:391-420", coveredBy: [{ file: testFiles + "workflow-canvas.test.ts",
      name: "places the original action in the narrow overlap of two curved host clips" }] },
  ],
  chrome: [{ selector: "icons.ts:24-134", coveredBy: [] }, { selector: "ocelle-button.ts:224-253", coveredBy: [] }],
  button: [{ selector: "ocelle-button.ts:511-540", coveredBy: [] }],
} as const;

type Source = { readonly name: keyof typeof designs; readonly head: string; readonly base: string; readonly tree: string; readonly diff: string };
interface Job {
  readonly id: number;
  readonly name: string;
  readonly run_id?: number;
  readonly run_attempt?: number | undefined;
  readonly head_sha?: string;
  readonly status: string;
  readonly conclusion: string;
  readonly started_at: string;
  readonly completed_at: string;
}

// Keep this probe runnable in shallow CI checkouts. Git responds with the pinned source trees and the historical
// diff headers captured at the source pins. The observed command, evidence format and classification are real.
const fakeGit = `#!/usr/bin/env node
const fs = require("node:fs");
const sources = JSON.parse(fs.readFileSync(process.env.SHADOW_FIXTURE_SOURCES, "utf8"));
const [verb, ...args] = process.argv.slice(2);
const lookup = sources.find((source) => args.includes(source.head) || args.includes(source.head + "^{tree}"));
if (verb === "rev-parse" && args[0] === "HEAD") console.log(process.env.GITHUB_SHA);
else if (verb === "rev-parse" && lookup) console.log(lookup.tree);
else if (verb === "show" && args.at(-1) === process.env.GITHUB_SHA) console.log(process.env.PR_BASE, process.env.PR_HEAD);
else if (verb === "merge-base" && lookup && args[1] === lookup.base) process.exitCode = 0;
else if (verb === "diff" && lookup && args.includes(lookup.base)) console.log(lookup.diff);
else process.exitCode = 2;
`;

export function hostedFixture() {
  const root = tempDir("compact-hosted");
  const sourcePath = join(repo, "gates/test/fixtures/mutation-compact-hosted-sources.json");
  const sources = JSON.parse(readFileSync(sourcePath, "utf8")) as readonly Source[];
  const put = (path: string, value: unknown) => writeFileSync(join(root, path), JSON.stringify(value));
  const repoRef = { full_name: repository };
  put("event.json", { pull_request: { number: prNumber, head: { sha: prHead, repo: repoRef }, base: { sha: prBase, repo: repoRef } } });
  put("run.json", { id: runId, run_attempt: 1, path: workflow, event: "pull_request", head_sha: prHead,
    repository: repoRef, head_repository: repoRef });
  writeFileSync(join(root, "git"), fakeGit, { mode: 0o700 });
  const jobs: Job[] = [];
  const artifacts = [];
  for (const { name, head, base, tree, diff } of sources) {
    const pieces = designs[name];
    const files = changedFiles(diff);
    const arms = name === "button" ? { first: [0], second: [0] } : { first: [0], second: [1], candidate: [0, 1] };
    for (const [side, indexes] of Object.entries(arms)) {
      const arm = `${name}-${side}`;
      const selectors = indexes.map((index) => elements + pieces[index]?.selector);
      const selected = selectFiles(files, selectors.join(","));
      if (!("files" in selected)) throw new Error("invalid hosted fixture selection");
      const mutants = selected.files.map(({ path, ranges }, index) => {
        const [range] = ranges;
        if (range === undefined) throw new Error("empty hosted fixture range");
        return { path, status: "Killed", mutatorName: "Fixture", replacement: "changed", static: path.endsWith("/icons.ts"),
          location: { start: { line: range.start, column: 0 }, end: { line: range.start, column: 1 } },
          coveredBy: pieces[indexes[index] ?? -1]?.coveredBy };
      });
      const artifact = `mutation-compact-${arm}-1`;
      mkdirSync(join(root, "receipts", artifact), { recursive: true });
      put(`receipts/${artifact}/receipt.json`, {
        arm, pins: { repository, workflow, runId: String(runId), attempt: 1, prNumber, prHead, prBase, merge,
          sourceHead: head, sourceBase: base, sourceTree: tree, runtime },
        selectors, ranges: mutateSpecs(selected.files), verdict: 0, configuration: "stryker.elements.config.json", testSelection: "full",
        baseline: { tests: 1, elapsedMs: 100 }, totalMs: 200, mutants, zeroEntries: [],
      });
      artifacts.push({ id: 200 + jobs.length, name: artifact, expired: false, workflow_run: { id: runId, head_sha: prHead } });
      jobs.push({ id: 100 + jobs.length, name: arm, status: "completed", conclusion: "success",
        run_id: runId, run_attempt: 1, head_sha: prHead, started_at: "2026-12-04T01:00:00Z", completed_at: "2026-12-04T01:00:05Z" });
    }
  }
  put("artifacts.json", artifacts);
  return { jobs, compare: (selectedJobs: readonly Job[]) => {
    put("jobs-1.json", selectedJobs);
    return runGate("gates/bin/mutation-compact-shadow.ts", ["compare", runtime, root], { cwd: root, env: {
      ...baseEnv(), GITHUB_REPOSITORY: repository, GITHUB_SHA: merge, GITHUB_RUN_ID: String(runId), GITHUB_RUN_ATTEMPT: "1",
      PR_HEAD: prHead, PR_BASE: prBase, PR_NUMBER: String(prNumber), GITHUB_EVENT_PATH: join(root, "event.json"),
      PATH: root + delimiter + (process.env.PATH ?? ""), SHADOW_FIXTURE_SOURCES: sourcePath,
    } });
  } };
}
