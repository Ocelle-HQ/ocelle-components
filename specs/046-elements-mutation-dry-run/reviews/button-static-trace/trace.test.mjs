import assert from "node:assert/strict";
import { test } from "node:test";
import { createObserver, reconcile } from "./trace.mjs";

const file = "packages/elements/src/ocelle-button.ts";
const testFile = "packages/elements/test/exports.test.ts";
const name = "@ocelle/elements root exports > exports exactly the public element classes in code-point order";
const location = { start: { line: 668, column: 8 }, end: { line: 668, column: 23 } };
const taskId = "browser-native-task";
const failure = 'Failed to execute \'define\' on \'CustomElementRegistry\': "" is not a valid custom element name';
const active = {
  id: "local-mutant",
  fileName: file,
  location: { start: { line: 667, column: 7 }, end: { line: 667, column: 22 } },
  mutatorName: "StringLiteral",
  replacement: '""',
};
const report = {
  files: { [file]: { mutants: [{
    id: active.id, location, mutatorName: active.mutatorName, replacement: active.replacement,
    status: "Killed", static: true, killedBy: ["actual-report-test"], coveredBy: ["actual-report-test"],
    testsCompleted: 1100, duration: 1550, statusReason: failure,
  }] } },
  testFiles: { [testFile]: { tests: [{
    id: "actual-report-test", name, location: { start: { line: 20, column: 3 } },
  }] } },
};

function fixture({ event = "test-prepare", skew = 0, duplicate = false, foreign = false,
  status = "fail", badActivation = false, result = "killed", rootStart = 1550 } = {}) {
  let now = 100;
  let wallAdjustment = 0;
  const observer = createObserver({ monotonic: () => now, wall: () => 10_000 + now + wallAdjustment });
  observer.initStarted();
  now = 200;
  observer.initFinished();
  now = 350;
  observer.mutantStarted({ activeMutant: active, mutantActivation: badActivation ? "runtime" : "static" });
  now = 1600;
  wallAdjustment = skew;
  const task = { id: taskId, type: "test", project: "elements", file: foreign ? "other.test.ts" : testFile,
    name, line: 20, column: 3, startTime: 10_000 + rootStart, state: "run" };
  observer.nativeTask([taskId, event], task);
  if (duplicate) observer.nativeTask([taskId, event], task);
  now = 1700;
  observer.nativeTask([taskId, "test-finished"], { ...task, state: status, error: failure });
  now = 1900;
  return observer.mutantFinished({ status: result, nrOfTests: 1100 });
}

test("reconciles comparable observed stages with a uniquely matched killed mutant and test", () => {
  const trace = fixture();
  const result = reconcile(trace, report);
  assert.equal(result.workerInitMs, 100);
  assert.equal(result.readyToInvokeMs, 150);
  assert.deepEqual(result.invocationToTestStartMs, [1194, 1206]);
  assert.equal(result.failureEventToReturnMs, 200);
  assert.equal(result.testsCompleted, 1100);
  assert.equal(result.originalRunId, 47400154833);
  assert.equal(result.originalMutantId, "6");
  assert.equal(result.originalTestId, "2054");
});

test("rejects fake senders, duplicate observations, clock drift and non-static or failed identity", () => {
  for (const options of [{ event: "onTestCaseReady" }, { skew: 25 }, { duplicate: true },
    { foreign: true }, { status: "skip" }, { badActivation: true }, { result: "survived" },
    { rootStart: 2000 }, { rootStart: 100 }]) {
    assert.equal(reconcile(fixture(options), report), undefined, JSON.stringify(options));
  }
});

test("rejects report joins from a different case, mutant or stale attempt", () => {
  const trace = fixture();
  for (const edit of [
    (copy) => { copy.files[file].mutants[0].id = "foreign"; },
    (copy) => { copy.files[file].mutants.push(copy.files[file].mutants[0]); },
    (copy) => { copy.files[file].mutants[0].static = false; },
    (copy) => { copy.files[file].mutants[0].testsCompleted = 1101; },
    (copy) => { copy.files[file].mutants[0].killedBy = ["2054"]; },
    (copy) => { copy.testFiles[testFile].tests[0].location.start.column = 4; },
  ]) {
    const copy = structuredClone(report);
    edit(copy);
    assert.equal(reconcile(trace, copy), undefined);
  }
  assert.equal(reconcile({ ...trace, clock: "foreign" }, report), undefined);
  assert.equal(reconcile(undefined, report), undefined);
});

test("uses raw Vitest task packs and retains no result when native updates are unavailable", async () => {
  const { acceptTaskUpdates, attachPinnedRunner } = await import("./trace.mjs");
  const calls = [];
  const taskFile = { projectName: "elements (chromium)", filepath: testFile };
  const task = { id: taskId, type: "test", name: name.split(" > ")[1], file: taskFile,
    suite: { name: name.split(" > ")[0], suite: taskFile }, location: { line: 20, column: 3 },
    result: { state: "fail", startTime: 1234, errors: [{ message: failure }] } };
  acceptTaskUpdates({ isActive: () => true, nativeTask: (...args) => calls.push(args) },
    [[taskId, "onTestCaseReady"], [taskId, "test-prepare"]], () => task);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1].name, name);
  assert.equal(calls[0][1].startTime, 1234);

  const result = { status: "killed", nrOfTests: 1100 };
  const captured = [];
  const runner = { async init() { this.ctx = {}; }, async mutantRun() { return result; } };
  assert.equal(attachPinnedRunner(runner, { save: (trace) => captured.push(trace) }), true);
  assert.equal(attachPinnedRunner(runner, { save: () => {} }), false);
  await runner.init();
  assert.equal(await runner.mutantRun({ activeMutant: active, mutantActivation: "static" }), result);
  assert.deepEqual(captured, [undefined]);
});
