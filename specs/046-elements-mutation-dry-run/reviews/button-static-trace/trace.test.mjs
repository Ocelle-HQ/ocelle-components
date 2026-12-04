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
  status = "fail", badActivation = false, result = "killed", rootStart = 1550,
  checkoutRoot, sandboxRoot, mutantFile = active.fileName, sandboxFileName, nativeFile = testFile } = {}) {
  let now = 100;
  let wallAdjustment = 0;
  const observer = createObserver({ checkoutRoot, sandboxRoot, monotonic: () => now, wall: () => 10_000 + now + wallAdjustment });
  observer.initStarted();
  now = 200;
  observer.initFinished();
  now = 350;
  observer.mutantStarted({ activeMutant: { ...active, fileName: mutantFile }, sandboxFileName, mutantActivation: badActivation ? "runtime" : "static" });
  now = 1600;
  wallAdjustment = skew;
  const task = { id: taskId, type: "test", project: "elements", file: foreign ? "other.test.ts" : nativeFile,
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

test("lookup and capture failures cannot replace the underlying stock result", async () => {
  const { attachPinnedRunner } = await import("./trace.mjs");
  const stock = { status: "killed", nrOfTests: 1100 };
  const lookup = new Map();
  lookup.get = () => { throw new Error("observer lookup failed"); };
  const receipts = [];
  const runner = {
    async init() { this.ctx = { reporters: [], state: { idMap: lookup } }; },
    async mutantRun() {
      await this.ctx.reporters[0].onTaskUpdate([], [[taskId, "test-prepare"]]);
      return stock;
    },
  };
  attachPinnedRunner(runner, { save: (trace) => receipts.push(trace) });
  await runner.init();
  assert.equal(await runner.mutantRun({ activeMutant: active, mutantActivation: "static" }), stock);
  assert.deepEqual(receipts, [undefined]);
});

test("stock init and mutant results survive reporter attachment and asynchronous sink failures", async () => {
  const { attachPinnedRunner } = await import("./trace.mjs");
  const initialized = { initialized: true };
  const stock = { status: "killed", nrOfTests: 1100 };
  const runner = {
    async init() {
      this.ctx = { reporters: Object.freeze([]), state: { idMap: new Map() } };
      return initialized;
    },
    async mutantRun() { return stock; },
  };
  const calls = [];
  attachPinnedRunner(runner, { save: async (trace) => {
    calls.push(trace);
    throw new Error("async observer sink failed");
  } });
  assert.equal(await runner.init(), initialized);
  assert.equal(await runner.mutantRun({ activeMutant: active, mutantActivation: "static" }), stock);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, [undefined]);
});

test("stock errors remain the original rejection objects", async () => {
  const { attachPinnedRunner } = await import("./trace.mjs");
  const rawInitError = new Error("runner init failure");
  const rawMutantError = new Error("runner mutant failure");
  const runner = {
    async init() { throw rawInitError; },
    async mutantRun() { throw rawMutantError; },
  };
  const receipts = [];
  attachPinnedRunner(runner, { save: (trace) => receipts.push(trace) });
  await assert.rejects(runner.init(), (error) => error === rawInitError);
  await assert.rejects(runner.mutantRun({ activeMutant: active, mutantActivation: "static" }),
    (error) => error === rawMutantError);
  assert.deepEqual(receipts, []);
});

test("a rejected evidence sink cannot produce an unhandled runner failure", async () => {
  const { attachPinnedRunner } = await import("./trace.mjs");
  const stock = { status: "killed", nrOfTests: 1100 };
  const runner = { async init() { this.ctx = {}; }, async mutantRun() { return stock; } };
  attachPinnedRunner(runner, { save: async () => { throw new Error("sink rejection control"); } });
  await runner.init();
  assert.equal(await runner.mutantRun({ activeMutant: active, mutantActivation: "static" }), stock);
  await new Promise((resolve) => setImmediate(resolve));
});

test("binds the original mutant path and sandbox task path independently", () => {
  const checkoutRoot = "/private/checkout";
  const sandboxRoot = "/private/checkout/.stryker-tmp/sandbox-1";
  const paths = { checkoutRoot, sandboxRoot, mutantFile: `${checkoutRoot}/${file}`,
    sandboxFileName: `${sandboxRoot}/${file}`, nativeFile: `${sandboxRoot}/${testFile}` };
  assert.equal(reconcile(fixture(paths), report)?.testsCompleted, 1100);
  for (const wrong of [
    { mutantFile: `${sandboxRoot}/${file}` },
    { sandboxFileName: `${checkoutRoot}/${file}` },
    { sandboxFileName: undefined },
    { nativeFile: `${checkoutRoot}/${testFile}` },
    { nativeFile: "/outside/checkout/" + testFile },
    { nativeFile: testFile },
  ]) assert.equal(reconcile(fixture({ ...paths, ...wrong }), report), undefined);
});

for (const locked of ["init", "mutantRun"]) {
  test(`refuses a locked ${locked} without partial hooks or a stale attached mark`, async () => {
    const { attachPinnedRunner } = await import("./trace.mjs");
    const save = () => {};
    const runner = { async init() {}, async mutantRun() {} };
    Object.defineProperty(runner, locked, { writable: false });
    const before = Object.getOwnPropertyDescriptors(runner);
    let attached;
    let failure;
    try {
      attached = attachPinnedRunner(runner, { save });
    } catch (error) {
      failure = error;
    }
    assert.deepEqual(Object.getOwnPropertyDescriptors(runner), before);
    assert.equal(failure, undefined);
    assert.equal(attached, false);
    Object.defineProperty(runner, locked, { writable: true });
    assert.equal(attachPinnedRunner(runner, { save }), true);
    assert.equal(attachPinnedRunner(runner, { save }), false);
  });
}

test("requires real data methods and refuses proxy traps and sealed inherited slots", async () => {
  const { attachPinnedRunner } = await import("./trace.mjs");
  const save = () => {};
  let inspected = 0;
  const accessor = { init() {}, get mutantRun() { inspected++; return () => {}; } };
  const proxy = new Proxy({ init() {}, mutantRun() {} }, {
    get(target, key, receiver) { inspected++; return Reflect.get(target, key, receiver); },
    defineProperty(target, key, descriptor) { inspected++; return Reflect.defineProperty(target, key, descriptor); },
  });
  const sealed = Object.preventExtensions(Object.create({ init() {}, mutantRun() {} }));
  for (const runner of [accessor, proxy, sealed]) assert.equal(attachPinnedRunner(runner, { save }), false);
  assert.equal(inspected, 0);
  assert.deepEqual(Object.keys(sealed), []);
});

test("preserves both existing method descriptor flags when it installs both hooks", async () => {
  const { attachPinnedRunner } = await import("./trace.mjs");
  const stock = async () => {};
  const runner = Object.defineProperties({}, {
    init: { value: stock, configurable: false, enumerable: false, writable: true },
    mutantRun: { value: stock, configurable: true, enumerable: true, writable: true },
  });
  assert.equal(attachPinnedRunner(runner, { save() {} }), true);
  for (const [name, configurable, enumerable] of [["init", false, false], ["mutantRun", true, true]]) {
    const { value, ...flags } = Object.getOwnPropertyDescriptor(runner, name);
    assert.notEqual(value, stock);
    assert.deepEqual(flags, { configurable, enumerable, writable: true });
  }
});
