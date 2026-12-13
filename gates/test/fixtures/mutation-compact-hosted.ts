import childProcess from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { format } from "node:util";
import { vi } from "vitest";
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

// Stub only child-process requests for the captured historical Git inputs in shallow test checkouts.
const gitQueries = String.raw`import childProcess from "node:child_process";
import { readFileSync, appendFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const sources = JSON.parse(readFileSync(process.env.SHADOW_FIXTURE_SOURCES, "utf8"));
childProcess.execFileSync = (executable, [verb, ...args]) => {
  appendFileSync(process.env.SHADOW_GIT_REQUESTS, JSON.stringify({ executable, verb, args }) + "\n");
  const lookup = sources.find((source) => args.includes(source.head) || args.includes(source.head + "^{tree}"));
  if (verb === "rev-parse" && args[0] === "HEAD") return process.env.GITHUB_SHA;
  if (verb === "rev-parse" && lookup) return lookup.tree;
  if (verb === "show" && args.at(-1) === process.env.GITHUB_SHA) return process.env.PR_BASE + " " + process.env.PR_HEAD;
  if (verb === "merge-base" && lookup && args[1] === lookup.base) return "";
  if (verb === "diff" && lookup && args.includes(lookup.base)) return lookup.diff;
  throw new Error("unexpected Git fixture request: " + verb);
};
syncBuiltinESMExports();
`;

interface Artifact {
  readonly id: number;
  readonly name: string;
  readonly expired: boolean;
  readonly workflow_run: { readonly id: number; readonly head_sha: string };
}

export function hostedFixture(attempts = 1) {
  const root = tempDir("compact-hosted");
  const sourcePath = join(repo, "gates/test/fixtures/mutation-compact-hosted-sources.json");
  const sources = JSON.parse(readFileSync(sourcePath, "utf8")) as readonly Source[];
  const put = (path: string, value: unknown) => writeFileSync(join(root, path), JSON.stringify(value));
  const repoRef = { full_name: repository };
  put("event.json", { pull_request: { number: prNumber, head: { sha: prHead, repo: repoRef }, base: { sha: prBase, repo: repoRef } } });
  put("run.json", { id: runId, run_attempt: attempts, path: workflow, event: "pull_request", head_sha: prHead,
    repository: repoRef, head_repository: repoRef });
  const preload = join(root, "git-queries.mjs");
  writeFileSync(preload, gitQueries);
  const gitLog = join(root, "git-requests.jsonl");
  const histories: Job[][] = Array.from({ length: attempts }, () => []);
  const artifacts: Artifact[] = [];
  const receiptPath = (arm: string, attempt: number) => `receipts/mutation-compact-${arm}-${String(attempt)}/receipt.json`;
  const inputs = { GITHUB_REPOSITORY: repository, GITHUB_SHA: merge, GITHUB_RUN_ID: String(runId), GITHUB_RUN_ATTEMPT: String(attempts),
    PR_HEAD: prHead, PR_BASE: prBase, PR_NUMBER: String(prNumber), GITHUB_EVENT_PATH: join(root, "event.json") };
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
      for (const [index, jobs] of histories.entries()) {
        const attempt = index + 1;
        const artifact = `mutation-compact-${arm}-${String(attempt)}`;
        mkdirSync(join(root, "receipts", artifact), { recursive: true });
        put(receiptPath(arm, attempt), {
          arm, pins: { repository, workflow, runId: String(runId), attempt, prNumber, prHead, prBase, merge,
            sourceHead: head, sourceBase: base, sourceTree: tree, runtime },
          selectors, ranges: mutateSpecs(selected.files), verdict: 0, configuration: "stryker.elements.config.json", testSelection: "full",
          baseline: { tests: 1, elapsedMs: 100 }, totalMs: 200, mutants, zeroEntries: [],
        });
        artifacts.push({ id: 200 + artifacts.length, name: artifact, expired: false, workflow_run: { id: runId, head_sha: prHead } });
        jobs.push({ id: 100 + index * 10 + jobs.length, name: arm, status: "completed", conclusion: "success",
          run_id: runId, run_attempt: attempt, head_sha: prHead, started_at: "2026-12-04T01:00:00Z",
          completed_at: arm === "button-first" && attempt === 1 ? "2026-12-04T01:00:20Z" : "2026-12-04T01:00:05Z" });
      }
    }
  }
  const populate = (jobs: readonly Job[], prior: readonly (readonly Job[])[], uploads: readonly Artifact[]) => {
    put("artifacts.json", uploads);
    for (const [index, rows] of [...prior, jobs].entries()) put(`jobs-${String(index + 1)}.json`, rows);
  };
  populate(histories.at(-1) ?? [], histories.slice(0, -1), artifacts);
  return {
    root, sources, put, populate, inputs,
    jobs: histories.at(-1) ?? [],
    history: histories,
    artifacts,
    gitRequests: () => readFileSync(gitLog, "utf8").trimEnd().split("\n").map((line): { executable: string } => JSON.parse(line) as { executable: string }),
    removeReceipt: (arm: string, attempt: number) => rmSync(join(root, receiptPath(arm, attempt))),
    changeReceipt: (arm: string, attempt: number, change: (receipt: Record<string, unknown>) => unknown) => {
      const file = receiptPath(arm, attempt);
      put(file, change(JSON.parse(readFileSync(join(root, file), "utf8")) as Record<string, unknown>));
    },
    compare: (selectedJobs: readonly Job[], prior: readonly (readonly Job[])[] = histories.slice(0, -1), uploads: readonly Artifact[] = artifacts) => {
      populate(selectedJobs, prior, uploads);
      return runGate("gates/bin/mutation-compact-shadow.ts", ["compare", runtime, root], { cwd: root, env: {
        ...baseEnv(), ...inputs,
        NODE_OPTIONS: `--import=${pathToFileURL(preload).href}`, SHADOW_FIXTURE_SOURCES: sourcePath, SHADOW_GIT_REQUESTS: gitLog,
      } });
    },
  };
}

interface Request {
  readonly executable: string;
  readonly args: readonly string[];
  readonly cwd: string | undefined;
  readonly encoding: string | undefined;
  readonly maxBuffer: number | undefined;
}

interface ChildReply {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly error?: Error;
}

interface Boundary {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly argv?: readonly string[];
  readonly git?: (request: Request, fallback: () => string) => string;
  readonly child?: ChildReply;
}

/** Exercise the production entry in the ordinary Vitest process. Only actual child-process requests are intercepted. */
export function commandFixture(attempts = 1) {
  const fixture = hostedFixture(attempts);
  const collectRoot = tempDir("compact-collect");
  const output = join(fixture.root, "collected.json");
  const canvas = fixture.sources.find(({ name }) => name === "canvas");
  if (canvas === undefined) throw new Error("Missing historical canvas fixture");
  const workspaceGit = (request: Request): string => {
    const [verb, ...args] = request.args;
    if (request.cwd === collectRoot) {
      if (verb === "rev-parse" && args[0] === "HEAD") return canvas.head;
      if (verb === "rev-parse" && args[0] === "HEAD^{tree}") return canvas.tree;
      if (verb === "status") return "";
    }
    if (verb === "rev-parse" && args[0] === "HEAD") return merge;
    if (verb === "show" && args.at(-1) === merge) return `${prBase} ${prHead}`;
    const source = fixture.sources.find(({ head }) => args.includes(head) || args.includes(`${head}^{tree}`));
    if (source !== undefined) {
      if (verb === "rev-parse") return `${source.tree}\n`;
      if (verb === "merge-base" && args[1] === source.base) return "";
      if (verb === "diff" && args.includes(source.base)) return source.diff;
    }
    throw new Error(`Unexpected Git fixture request ${request.args.join(" ")}`);
  };

  const run = async (args: readonly string[] | undefined, boundary: Boundary = {}) => {
    const { runMutationCompactShadow } = await import("../../bin/mutation-compact-shadow.ts");
    const requests: Request[] = [];
    const spawned: Request[] = [];
    let stdout = "";
    let stderr = "";
    const git = vi.spyOn(childProcess, "execFileSync").mockImplementation((executable, argv = [], options) => {
      const cwd = typeof options?.cwd === "string" ? options.cwd : undefined;
      const request = { executable, args: argv, cwd, encoding: options?.encoding ?? undefined, maxBuffer: options?.maxBuffer };
      requests.push(request);
      return boundary.git === undefined ? workspaceGit(request) : boundary.git(request, () => workspaceGit(request));
    });
    const spawn = vi.spyOn(childProcess, "spawnSync").mockImplementation(((executable, argv, options) => {
      spawned.push({ executable, args: argv, cwd: options?.cwd, encoding: options?.encoding, maxBuffer: options?.maxBuffer });
      if (boundary.child === undefined) throw new Error("Unexpected Mutation process request");
      return boundary.child;
    }) as (executable: string, argv: readonly string[], options?: Request) => ChildReply as typeof childProcess.spawnSync);
    syncBuiltinESMExports();
    const out = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => { stdout += String(chunk); return true; });
    const err = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => { stderr += String(chunk); return true; });
    const log = vi.spyOn(console, "log").mockImplementation((...values: unknown[]) => { stdout += `${format(...values)}\n`; });
    const error = vi.spyOn(console, "error").mockImplementation((...values: unknown[]) => { stderr += `${format(...values)}\n`; });
    const savedArgs = process.argv;
    const savedExit = process.exitCode;
    process.exitCode = undefined;
    if (boundary.argv !== undefined) process.argv = [process.execPath, "mutation-compact-shadow.ts", ...boundary.argv];
    for (const [key, value] of Object.entries({ ...fixture.inputs, ...boundary.env })) vi.stubEnv(key, value);
    try {
      runMutationCompactShadow(args);
      return { code: process.exitCode ?? 0, stdout, stderr, requests, spawned };
    } finally {
      vi.unstubAllEnvs();
      process.exitCode = savedExit;
      process.argv = savedArgs;
      error.mockRestore();
      log.mockRestore();
      err.mockRestore();
      out.mockRestore();
      spawn.mockRestore();
      git.mockRestore();
      syncBuiltinESMExports();
    }
  };
  return { ...fixture, run, runtime, collectRoot, canvas, output,
    collectArgs: ["collect", runtime, "canvas-first", collectRoot, output] as const,
    compareArgs: ["compare", runtime, fixture.root] as const,
    collected: () => existsSync(output) ? readFileSync(output, "utf8") : undefined,
  };
}
