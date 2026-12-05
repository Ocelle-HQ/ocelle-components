import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { closeSync, fstatSync, openSync, readFileSync, realpathSync, writeSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { dirname, join } from "node:path";
import { PassThrough } from "node:stream";
import { StringDecoder } from "node:string_decoder";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const [mode, evidenceDirectory] = process.argv.slice(2);
assert(["self-test", "plan", "reject", "live"].includes(mode), "expected self-test, plan, reject or live");
const pins = JSON.parse(readFileSync(join(here, "pins.json"), "utf8"));
const { base, selector, ranges } = pins;
const { head, tree } = pins.control;
const root = join(evidenceDirectory, "checkout");
const stryker = join(root, "node_modules", "@stryker-mutator", "core", "bin", "stryker.js");
const expectedChildArguments = [stryker, "run", "stryker.config.json", "--mutate", ranges];
const ordinarySpawn = childProcess.spawn;
const started = process.hrtime.bigint();
const maxLine = 65_536;
const safeNumber = (value) => Number(value.replaceAll(",", ""));

function lifecycle(line) {
  const text = line.replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, "");
  let match = /Instrumented ([\d,]+) source file\(s\) with ([\d,]+) mutant\(s\)/.exec(text);
  if (match) return { kind: "instrumented", files: safeNumber(match[1]), mutants: safeNumber(match[2]) };
  if (/Starting initial test run \(vitest test runner/.test(text)) return { kind: "initial-start" };
  match = /Initial test run succeeded\. Ran ([\d,]+) tests in .*\(net ([\d.]+) ms, overhead ([\d.]+) ms\)/.exec(text);
  if (match) return { kind: "initial-end", tests: safeNumber(match[1]), netMs: Number(match[2]), overheadMs: Number(match[3]) };
  match = /Detected ([\d,]+) static mutants \([\d.]+% of total\) that are estimated to take ([\d.]+)%/.exec(text);
  if (match) return { kind: "static-estimate", mutants: safeNumber(match[1]), predictedTestTimePercent: Number(match[2]) };
  match = /Checking done, creating ([\d,]+) additional test runner process\(es\)/.exec(text);
  if (match) return { kind: "checker-handoff", additionalRunners: safeNumber(match[1]) };
  match = /Mutation testing\s+([\d.]+)%\s+\([^()]*\)\s+([\d,]+)\/([\d,]+) tested/.exec(text);
  if (match) return { kind: "progress", percent: Number(match[1]), done: safeNumber(match[2]), total: safeNumber(match[3]) };
  if (/MutationTestExecutor.*Done in /.test(text)) return { kind: "mutation-executor-end" };
  if (/Your report can be found at:|Mutation test report written to /.test(text)) return { kind: "report-written" };
  return undefined;
}

function observeStream(stream, name, record) {
  const decoder = new StringDecoder("utf8");
  let remainder = "";
  let dropped = false;
  function consume(text) {
    const parts = text.split(/[\r\n]/);
    for (const part of parts.slice(0, -1)) {
      if (!dropped && remainder.length + part.length <= maxLine) {
        const event = lifecycle(remainder + part);
        if (event) record({ ...event, stream: name });
      }
      remainder = "";
      dropped = false;
    }
    const next = parts.at(-1);
    if (!dropped && remainder.length + next.length <= maxLine) remainder += next;
    else {
      remainder = "";
      dropped = true;
    }
  }
  stream.on("data", (chunk) => consume(decoder.write(chunk)));
  stream.on("end", () => consume(decoder.end() + "\n"));
}

const observerReceipt = (fd) => {
  let count = 0;
  let writeFailed = false;
  return {
    record(event) {
      if (writeFailed || count >= 4096) return;
      try {
        const timeMs = Number(process.hrtime.bigint() - started) / 1e6;
        writeSync(fd, JSON.stringify({ timeMs, utc: new Date().toISOString(), ...event }) + "\n");
        count++;
      } catch {
        writeFailed = true;
      }
    },
    healthy() { return !writeFailed && count < 4096; },
  };
};

function observerFile(path) {
  // The shell creates its unique run directory. Refuse a reused or nonregular evidence target.
  const fd = openSync(path, "wx", 0o600);
  assert(fstatSync(fd).isFile(), "telemetry destination must be a regular file");
  return fd;
}

function prepareGate(mode, receipt, strykerEnv) {
  let seen = 0;
  const expectedEnv = strykerEnv(process.env);
  childProcess.spawn = function observedSpawn(command, args, options) {
    if (Array.isArray(args) && args[0] === stryker) {
      assert.equal(mode, "live", "non-live parity arm must not launch Stryker");
      assert.equal(seen, 0, "only the one pinned non-element Stryker child is allowed");
      assert.equal(command, process.execPath, "Node binary differs from the ordinary gate");
      assert(isDeepStrictEqual(args, expectedChildArguments), "Stryker argv differs from the ordinary gate");
      assert.equal(options.cwd, root, "Stryker cwd differs from the intended checkout");
      assert(isDeepStrictEqual(options.env, expectedEnv), "Stryker environment differs from the ordinary gate");
      assert.deepEqual(Object.keys(options).sort(), ["cwd", "env"], "Stryker process options differ");
      seen++;
      const child = Reflect.apply(ordinarySpawn, this, arguments);
      receipt.record({ kind: "child-start", pid: child.pid ?? null, matchedArgv: true, matchedEnvironment: true });
      observeStream(child.stdout, "stdout", receipt.record);
      observeStream(child.stderr, "stderr", receipt.record);
      child.on("error", () => receipt.record({ kind: "child-error" }));
      child.on("close", (code, signal) => {
        const safeSignal = [null, "SIGINT", "SIGTERM", "SIGKILL", "SIGABRT", "SIGSEGV"].includes(signal) ? signal : "other";
        receipt.record({ kind: "child-close", code, signal: safeSignal });
      });
      return child;
    }
    return Reflect.apply(ordinarySpawn, this, arguments);
  };
  syncBuiltinESMExports();
  return () => {
    childProcess.spawn = ordinarySpawn;
    syncBuiltinESMExports();
    return seen;
  };
}

async function parityWitness() {
  const { runTool } = await import(pathToFileURL(join(root, "gates/lib/spawn.ts")));
  const lines = [
    "ignored test-only canary",
    "Instrumented 2 source file(s) with 106 mutant(s)",
    "Starting initial test run (vitest test runner with \"perTest\" coverage analysis).",
    "Initial test run succeeded. Ran 9 tests in 1 second (net 530 ms, overhead 470 ms).",
  ];
  const script = `process.stdout.write(${JSON.stringify(lines.slice(0, 2).join("\n") + "\n")});
    process.stderr.write(${JSON.stringify(lines.slice(2).join("\n") + "\n")}); process.exitCode = 3;`;
  const stock = await runTool(process.execPath, ["-e", script], root, process.env);
  const events = [];
  childProcess.spawn = function observedWitness() {
    const child = Reflect.apply(ordinarySpawn, this, arguments);
    observeStream(child.stdout, "stdout", (event) => events.push(event));
    observeStream(child.stderr, "stderr", (event) => events.push(event));
    return child;
  };
  syncBuiltinESMExports();
  let observed;
  try {
    observed = await runTool(process.execPath, ["-e", script], root, process.env);
  } finally {
    childProcess.spawn = ordinarySpawn;
    syncBuiltinESMExports();
  }
  const { pid: stockPid, ...stockResult } = stock;
  const { pid: observedPid, ...observedResult } = observed;
  assert(Number.isSafeInteger(stockPid) && stockPid > 0, "stock spawn must return a process ID");
  assert(Number.isSafeInteger(observedPid) && observedPid > 0, "observed spawn must return a process ID");
  assert.deepEqual(observedResult, stockResult);
  assert.equal(observed.exitCode, 3);
  assert.deepEqual(events.map(({ kind }) => kind).sort(), ["initial-end", "initial-start", "instrumented"]);
  assert(!JSON.stringify(events).includes("canary"));
  assert.deepEqual(lifecycle("Detected 94 static mutants (90% of total) that are estimated to take 99% of the time running the tests!"), {
    kind: "static-estimate", mutants: 94, predictedTestTimePercent: 99,
  });
  assert.deepEqual(lifecycle("Checking done, creating 4 additional test runner process(es)"), { kind: "checker-handoff", additionalRunners: 4 });
  const stream = new PassThrough();
  const splitEvents = [];
  observeStream(stream, "stdout", (event) => splitEvents.push(event));
  stream.write("Instrumented 2 source file(s) with ");
  stream.end("106 mutant(s)\r\nunrecognized /private/opening\n");
  await new Promise((resolve) => stream.on("end", resolve));
  assert.deepEqual(splitEvents, [{ kind: "instrumented", files: 2, mutants: 106, stream: "stdout" }]);
  process.stdout.write("Observed and stock runTool returned identical outputs and exit in the inert two-stream witness.\n");
}

assert.equal(process.versions.node, pins.tools.node);
assert.equal(realpathSync(root), root);
const git = (...argv) => childProcess.execFileSync("git", ["-C", root, ...argv], { encoding: "utf8" }).trim();
assert.equal(git("rev-parse", "HEAD"), head);
assert.equal(git("rev-parse", "HEAD^{tree}"), tree);
assert.equal(git("merge-base", head, base), base);
assert.equal(git("status", "--porcelain"), "");
process.chdir(root);

if (mode === "self-test") {
  await parityWitness();
} else {
  const fd = observerFile(join(evidenceDirectory, "child-events.jsonl"));
  const receipt = observerReceipt(fd);
  const { strykerEnv } = await import(pathToFileURL(join(root, "gates/lib/mutation/coverage.ts")));
  const restore = prepareGate(mode, receipt, strykerEnv);
  let code;
  try {
    // Import after patching the shared built-in; the stock gate and runTool still own all behavior.
    const { entry, processIo } = await import(pathToFileURL(join(root, "gates/lib/cli.ts")));
    const { run } = await import(pathToFileURL(join(root, "gates/bin/mutation.ts")));
    const command = mode === "plan" ? ["--plan"] : ["--files", mode === "reject" ? "gates/not-a-changed-file.ts" : selector];
    receipt.record({ kind: "gate-start", mode, head, base });
    code = await entry(run, ["--", "--base", base, ...command], processIo());
  } finally {
    const observedChildren = restore();
    receipt.record({ kind: "gate-return", code: code ?? null, observedChildren, telemetryComplete: receipt.healthy() });
    closeSync(fd);
  }
  process.exitCode = code;
}
