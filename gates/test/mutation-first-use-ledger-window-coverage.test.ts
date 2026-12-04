import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import * as ledger from "../bin/mutation-first-use-ledger.ts";

const { accountFirstUse } = ledger;

const pins = { head: "b".repeat(40), base: "a".repeat(40), tree: "c".repeat(40), runtime: "pinned runner" };
const workflows = [
  { id: 10, attempt: 1, path: ".github/workflows/standard.yml" },
  { id: 20, attempt: 1, path: ".github/workflows/candidate.yml" },
  { id: 30, attempt: 1, path: ".github/workflows/acquire.yml" },
];
const stamp = (seconds: number): string => new Date(Date.UTC(2026, 11, 4) + seconds * 1000).toISOString();

function fixture() {
  const planned = [
    { key: "standard-plan", run: 10, role: "plan", needs: [], start: 1, end: 2 },
    { key: "standard-a", run: 10, role: "mutation", needs: ["standard-plan"], start: 2, end: 12, selector: "a", initialMs: 4000 },
    { key: "standard-b", run: 10, role: "mutation", needs: ["standard-plan"], start: 2, end: 12, selector: "b", initialMs: 4000 },
    { key: "standard-verdict", run: 10, role: "verdict", needs: ["standard-a", "standard-b"], start: 12, end: 14 },
    { key: "candidate-plan", run: 20, role: "plan", needs: [], start: 1, end: 2 },
    { key: "compact", run: 20, role: "mutation", needs: ["candidate-plan"], start: 2, end: 9, selector: "a,b", initialMs: 3500 },
    { key: "acquire", run: 30, role: "acquire", needs: ["candidate-plan"], start: 2, end: 10, selector: "a,b", initialMs: 1500 },
    { key: "verify", run: 20, role: "verify", needs: ["acquire"], start: 10, end: 12 },
    { key: "candidate-verdict", run: 20, role: "verdict", needs: ["verify", "compact"], start: 12, end: 14 },
  ];
  const plan = {
    pins,
    runs: workflows,
    standard: { run: 10, verdict: "standard-verdict", jobs: planned.filter(({ run }) => run === 10).map(({ key }) => key) },
    candidate: { run: 20, verdict: "candidate-verdict", jobs: planned.filter(({ run }) => run !== 10).map(({ key }) => key) },
    jobs: planned.map(({ key, run, role, needs, selector }) => ({
      key, name: key, run, role, needs, selector, artifact: selector === undefined ? undefined : `timing-${key}`,
    })),
  };
  const observations = {
    runs: workflows.map(({ id, attempt, path }) => ({
      id, path, run_attempt: attempt, head_sha: pins.head, created_at: stamp(0), run_started_at: stamp(0),
    })),
    jobs: planned.map(({ key, run, start, end }, index) => ({
      id: index + 100, run_id: run, name: key, run_attempt: 1, head_sha: pins.head, status: "completed", conclusion: "success",
      created_at: stamp(start), started_at: stamp(start), completed_at: stamp(end),
    })),
    timings: planned.flatMap(({ run, selector, initialMs }, index) => selector === undefined ? [] : [{
      job: index + 100, run, attempt: 1, artifact: index + 200, pins, selector, initialMs, initialRuns: 1,
      artifactDigest: `sha256:${index.toString(16).padStart(64, "0")}`,
      outcomes: selector.split(",").map((input) => ({ input, ranges: [`${input}:1-3`], mutants: [`${input}:Killed`] })),
    }]),
    artifacts: planned.flatMap(({ key, run, selector, start }, index) => selector === undefined ? [] : [{
      id: index + 200, name: `timing-${key}`, expired: false, workflow_run: { id: run, head_sha: pins.head },
      digest: `sha256:${index.toString(16).padStart(64, "0")}`, uploader_job_id: index + 100, run_attempt: 1, created_at: stamp(start),
    }]),
  };
  return { plan, observations };
}

const matching = {
  matched: true,
  standard: { jobs: 4, initialRuns: 2, initialMs: 8000, jobMs: 23_000, wallMs: 14_000 },
  candidate: { jobs: 5, initialRuns: 2, initialMs: 5000, jobMs: 20_000, wallMs: 14_000 },
  supportsSavings: true,
};

describe("first-use Mutation ledger window and savings boundaries", () => {
  it("supports real initial-work savings at the same verdict wall time", () => {
    const { plan, observations } = fixture();
    expect(accountFirstUse(plan, observations)).toEqual(matching);
  });

  it("refuses savings for exactly equal initial work even when the candidate finishes earlier", () => {
    const { plan, observations } = fixture();
    const timings = observations.timings.map((row) => row.run === 20 ? { ...row, initialMs: 6500 } : row);
    const jobs = observations.jobs.map((job) => job.name === "candidate-verdict"
      ? { ...job, completed_at: stamp(13) }
      : job);
    expect(accountFirstUse(plan, { ...observations, timings, jobs })).toEqual({
      ...matching, candidate: { ...matching.candidate, initialMs: 8000, jobMs: 19_000, wallMs: 13_000 }, supportsSavings: false,
    });
  });

  it("rejects an unsafe total of individually valid initial runs but accepts exactly the largest safe total", () => {
    const { plan, observations } = fixture();
    const total = (a: number) => accountFirstUse(plan, { ...observations, timings: observations.timings.map((timing) =>
      timing.run === 10 && timing.selector === "a" ? { ...timing, initialRuns: a } : timing) });
    expect(total(Number.MAX_SAFE_INTEGER - 1)).toEqual({
      ...matching, standard: { ...matching.standard, initialRuns: Number.MAX_SAFE_INTEGER },
    });
    expect(total(Number.MAX_SAFE_INTEGER)).toEqual({ matched: false, reason: "window" });
  });

  it("rejects a companion workflow queued before the candidate even though its job queues inside the valid window", () => {
    const { plan, observations } = fixture();
    const runs = observations.runs.map((run) => run.id === 30 ? { ...run, created_at: stamp(-1) } : run);
    expect(accountFirstUse(plan, { ...observations, runs })).toEqual({ matched: false, reason: "window" });
  });

  it("rejects a verified work job extending past the verdict rather than truncating its elapsed time", () => {
    const { plan, observations } = fixture();
    const jobs = observations.jobs.map((job) => job.name === "compact" ? { ...job, completed_at: stamp(15) } : job);
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual({ matched: false, reason: "window" });
  });
});

const script = fileURLToPath(new URL("../bin/mutation-first-use-ledger.ts", import.meta.url));
const usage = "usage: mutation-first-use-ledger <plan.json> <observations.json>\n";

function ledgerProcess(args: readonly string[]) {
  const { status, signal, error, stdout, stderr } = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", timeout: 10_000 });
  return { status, signal, error, stdout, stderr };
}

function ledgerCommand(args: readonly string[]) {
  const command: unknown = Reflect.get(ledger, "runFirstUseLedger");
  expect(command).toBeTypeOf("function");
  const stdout = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const stderr = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const exitCode = process.exitCode;
  try {
    const status = (command as (argv: readonly string[]) => number)([process.execPath, script, ...args]);
    return { status, stdout: stdout.mock.calls, stderr: stderr.mock.calls, exitCode: process.exitCode, originalExitCode: exitCode };
  } finally {
    process.exitCode = exitCode;
    stdout.mockRestore();
    stderr.mockRestore();
  }
}

describe("first-use Mutation ledger executable", () => {
  it("imports without running the CLI or changing the caller's exit code", async () => {
    const argv = process.argv;
    const exitCode = process.exitCode;
    const stderr = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      process.argv = [process.execPath, script];
      vi.resetModules();
      expect((await import("../bin/mutation-first-use-ledger.ts")).accountFirstUse).toBeTypeOf("function");
      expect({ errors: stderr.mock.calls, exitCode: process.exitCode }).toEqual({ errors: [], exitCode });
    } finally {
      process.argv = argv;
      process.exitCode = exitCode;
      stderr.mockRestore();
    }
  });

  it.each([[], ["plan.json"], ["plan.json", "observations.json", "extra"]])("reports usage for arguments %j", (...args) => {
    expect(ledgerProcess(args)).toEqual({ status: 2, signal: null, error: undefined, stdout: "", stderr: usage });
  });

  it.each([[], ["plan.json"], ["plan.json", "observations.json", "extra"]])("reports the same usage through the CLI function for arguments %j", (...args) => {
    const result = ledgerCommand(args);
    expect(result).toEqual({ status: 2, stdout: [], stderr: [[usage.trimEnd()]], exitCode: result.originalExitCode, originalExitCode: result.originalExitCode });
  });

  it("runs successful, rejected and unreadable reports through the same CLI function", () => {
    const directory = mkdtempSync(join(tmpdir(), "mutation-first-use-ledger-command-"));
    try {
      const { plan, observations } = fixture();
      const planPath = join(directory, "plan.json");
      const observationsPath = join(directory, "observations.json");
      writeFileSync(planPath, JSON.stringify(plan));
      writeFileSync(observationsPath, JSON.stringify(observations));
      const accepted = ledgerCommand([planPath, observationsPath]);
      expect(accepted).toMatchObject({ status: 0, stdout: [[JSON.stringify(matching)]], stderr: [] });
      expect(accepted.exitCode).toBe(accepted.originalExitCode);
      writeFileSync(observationsPath, "null");
      expect(ledgerCommand([planPath, observationsPath])).toMatchObject({
        status: 2, stdout: [['{"matched":false,"reason":"evidence"}']], stderr: [],
      });
      expect(ledgerCommand([planPath, join(directory, "absent.json")])).toMatchObject({
        status: 2, stdout: [], stderr: [[expect.stringMatching(/^ENOENT: no such file or directory/)]] as unknown,
      });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("writes the exact JSON report and exits distinctly for matched and rejected observations", () => {
    const directory = mkdtempSync(join(tmpdir(), "mutation-first-use-ledger-"));
    try {
      const { plan, observations } = fixture();
      const planPath = join(directory, "plan.json");
      const observationsPath = join(directory, "observations.json");
      writeFileSync(planPath, JSON.stringify(plan));
      writeFileSync(observationsPath, JSON.stringify(observations));
      expect(ledgerProcess([planPath, observationsPath])).toEqual({
        status: 0, signal: null, error: undefined, stdout: `${JSON.stringify(matching)}\n`, stderr: "",
      });
      writeFileSync(observationsPath, "null");
      expect(ledgerProcess([planPath, observationsPath])).toEqual({
        status: 2, signal: null, error: undefined, stdout: '{"matched":false,"reason":"evidence"}\n', stderr: "",
      });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
