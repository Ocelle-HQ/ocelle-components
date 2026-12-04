import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { after, test } from "node:test";
import { installPinnedWorkerInit } from "./worker-init.mjs";

const initialCwd = process.cwd();
const temporary = realpathSync(mkdtempSync(resolve(tmpdir(), "worker-init-test-")));
const checkoutRoot = resolve(temporary, "checkout");
const sandboxRoot = resolve(checkoutRoot, ".stryker-tmp", "sandbox-fixture");
mkdirSync(sandboxRoot, { recursive: true });
mkdirSync(resolve(temporary, "foreign"));
symlinkSync(checkoutRoot, resolve(temporary, "aliased-checkout"));
process.chdir(sandboxRoot);
after(() => {
  process.chdir(initialCwd);
  rmSync(temporary, { recursive: true, force: true });
});
const approved = { checkoutRoot, sandboxRoot, save() {} };
const marker = {};

function fixture() {
  const events = [];
  class Adapter {
    ctx;
    init() { throw new Error("unwrapped fixture adapter"); }
    mutantRun() { throw new Error("fixture never runs a mutant"); }
  }
  class Worker {
    underlyingTestRunner = new Adapter();
    source = Promise.resolve(marker);
    init(...args) {
      events.push(["stock", this, args]);
      return this.source;
    }
  }
  const worker = new Worker();
  const options = {
    Worker, Adapter, originalInit: Worker.prototype.init,
    admit(worker, runner) { events.push(["admit", worker, runner]); return approved; },
    attach(runner, paths) { events.push(["attach", runner, paths]); return true; },
  };
  return { Worker, Adapter, worker, options, events };
}

test("wraps only the stock worker init and returns its identical promise", async () => {
  const { Worker, worker, options, events } = fixture();
  const args = [marker, 2, undefined];
  assert.equal(installPinnedWorkerInit(options), true);
  assert.notEqual(Worker.prototype.init, options.originalInit);
  assert.equal(worker.init(...args), worker.source);
  assert.deepEqual(events, [
    ["admit", worker, worker.underlyingTestRunner],
    ["attach", worker.underlyingTestRunner, approved],
    ["stock", worker, args],
  ]);
  assert.equal(await worker.source, marker);
});

test("rejects foreign receivers, inherited runners, wrong adapter prototypes and initialized adapters", () => {
  for (const change of [
    ({ Worker }) => new (class extends Worker {})(),
    ({ Worker, worker }) => Object.assign(Object.create(Object.assign(Object.create(Worker.prototype),
      { underlyingTestRunner: worker.underlyingTestRunner })), { source: worker.source }),
    ({ Worker, worker }) => {
      Object.defineProperty(worker, "underlyingTestRunner", { get() { throw new Error("must not invoke getter"); } });
      return worker;
    },
    ({ Adapter, worker }) => { worker.underlyingTestRunner = new (class extends Adapter {})(); return worker; },
    ({ worker }) => { worker.underlyingTestRunner.ctx = {}; return worker; },
  ]) {
    const f = fixture();
    const target = change(f);
    assert.equal(installPinnedWorkerInit(f.options), true);
    assert.equal(Reflect.apply(f.Worker.prototype.init, target, [marker]), target.source);
    assert.deepEqual(f.events, [["stock", target, [marker]]]);
  }
});

test("declines an unverified method or duplicate installation", () => {
  const { Worker, options } = fixture();
  assert.equal(installPinnedWorkerInit({ ...options, originalInit() {} }), false);
  assert.equal(Worker.prototype.init, options.originalInit);
  assert.equal(installPinnedWorkerInit(options), true);
  const wrapped = Worker.prototype.init;
  assert.equal(installPinnedWorkerInit(options), false);
  assert.equal(Worker.prototype.init, wrapped);
});

test("fails closed on refusal, root aliases, a missing path and mismatched worker cwd", () => {
  for (const admission of [
    undefined,
    { ...approved, checkoutRoot: sandboxRoot },
    { ...approved, checkoutRoot: resolve(checkoutRoot, "../aliased-checkout") },
    { ...approved, sandboxRoot: resolve(checkoutRoot, "../foreign") },
    { ...approved, sandboxRoot: resolve(sandboxRoot, "missing") },
    { ...approved, sandboxRoot: resolve(sandboxRoot, "../") },
  ]) {
    const f = fixture();
    f.options.admit = () => admission;
    assert.equal(installPinnedWorkerInit(f.options), true);
    assert.equal(f.worker.init(marker), f.worker.source);
    assert.deepEqual(f.events, [["stock", f.worker, [marker]]]);
  }
});

test("keeps refusal and observer failures out of the original stock return and rejection", async () => {
  for (const failure of ["admit", "attach"]) {
    const f = fixture();
    const original = new Error("stock rejection");
    f.options[failure] = () => { throw new Error("advisory failure"); };
    assert.equal(installPinnedWorkerInit(f.options), true);
    f.worker.source = Promise.reject(original);
    const result = f.worker.init(marker);
    assert.equal(result, f.worker.source);
    await assert.rejects(result, (error) => error === original);
    assert.deepEqual(f.events.at(-1), ["stock", f.worker, [marker]]);
  }
});

test("uses the archived observer on the exact owned runner", async () => {
  const { worker, options } = fixture();
  delete options.attach;
  const adapter = worker.underlyingTestRunner;
  const adapterCalls = [];
  adapter.init = async function (...args) { adapterCalls.push(["adapter", this, args]); this.ctx = { reporters: [], state: { idMap: new Map() } }; };
  const stockWorkerInit = function (...args) { return this.underlyingTestRunner.init(...args); };
  options.Worker.prototype.init = stockWorkerInit;
  options.originalInit = stockWorkerInit;
  assert.equal(installPinnedWorkerInit(options), true);
  await worker.init(marker);
  assert.equal(worker.underlyingTestRunner, adapter);
  assert.deepEqual(adapterCalls, [["adapter", adapter, [marker]]]);
  assert.equal(adapter.ctx.reporters.length, 1);
});

test("rechecks the exact uninitialized runner after synchronous admission", () => {
  for (const change of [
    ({ Adapter, worker }) => { worker.underlyingTestRunner = new Adapter(); },
    ({ worker }) => { worker.underlyingTestRunner.ctx = {}; },
    ({ worker }) => { Object.setPrototypeOf(worker.underlyingTestRunner, {}); },
  ]) {
    const f = fixture();
    f.options.admit = () => { change(f); return approved; };
    assert.equal(installPinnedWorkerInit(f.options), true);
    assert.equal(f.worker.init(marker), f.worker.source);
    assert.deepEqual(f.events, [["stock", f.worker, [marker]]]);
  }
});

test("declines runner proxies without reflecting their prototype or touching their getters", () => {
  const f = fixture();
  let inspections = 0;
  f.worker.underlyingTestRunner = new Proxy(f.worker.underlyingTestRunner, {
    getPrototypeOf(target) { inspections++; return Reflect.getPrototypeOf(target); },
    getOwnPropertyDescriptor(target, key) { inspections++; return Reflect.getOwnPropertyDescriptor(target, key); },
  });
  assert.equal(installPinnedWorkerInit(f.options), true);
  assert.equal(f.worker.init(marker), f.worker.source);
  assert.equal(inspections, 0);
  assert.deepEqual(f.events, [["stock", f.worker, [marker]]]);
});
