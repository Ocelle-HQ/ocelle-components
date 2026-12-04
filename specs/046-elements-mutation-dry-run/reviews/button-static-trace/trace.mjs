import { isAbsolute, relative } from "node:path";
import { types } from "node:util";

const file = "packages/elements/src/ocelle-button.ts";
const testFile = "packages/elements/test/exports.test.ts";
const testName = "@ocelle/elements root exports > exports exactly the public element classes in code-point order";
const invalidTag = '"" is not a valid custom element name';
const clock = "same-host-wall-to-worker-monotonic";
const maxSpanMs = 4_500_000;
const maxOffsetDriftMs = 2;
const clockAllowanceMs = 6;
const isInvalidTag = (error) => typeof error === "string" && error.includes(invalidTag);

function sameMutant(mutant, offset) {
  const { start, end } = mutant?.location ?? {};
  return mutant?.mutatorName === "StringLiteral" && mutant.replacement === '""' &&
    start?.line === 668 - offset && start.column === 8 - offset &&
    end?.line === 668 - offset && end.column === 23 - offset;
}

function admittedPath(root, path, requireAbsolute) {
  if (typeof path !== "string" || (requireAbsolute && !isAbsolute(path))) return undefined;
  const local = isAbsolute(path) ? relative(root, path) : path;
  return local && !isAbsolute(local) && !local.split("/").includes("..") ? local : undefined;
}

function isTarget(options, checkoutRoot, sandboxRoot) {
  const mutant = options?.activeMutant;
  const separateRoots = checkoutRoot !== sandboxRoot;
  return sameMutant(mutant, 1) && admittedPath(checkoutRoot, mutant.fileName, separateRoots) === file &&
    (!separateRoots || admittedPath(sandboxRoot, options.sandboxFileName, true) === file);
}

/** One bounded capture per worker instance, with no I/O on the timed path. */
export function createObserver({ checkoutRoot = process.cwd(), sandboxRoot = checkoutRoot, monotonic = () => performance.now(), wall = Date.now } = {}) {
  let initStart, ready, invocation, firstEpoch, arrival, failed, mutationId, startEpoch, nativeId;
  let invalid = false;
  let serviceMs = 0;
  let completed = false;

  function sample() {
    const before = monotonic();
    return { before, wall: wall(), after: monotonic() };
  }

  return {
    isActive() { return Boolean(invocation) && !completed; },
    initStarted() {
      if (initStart !== undefined) invalid = true;
      initStart = monotonic();
    },
    initFinished() {
      if (initStart === undefined || ready !== undefined) invalid = true;
      ready = monotonic();
    },
    mutantStarted(options) {
      const mutant = options?.activeMutant;
      if (!isTarget(options, checkoutRoot, sandboxRoot)) return;
      if (ready === undefined || invocation || options.mutantActivation !== "static" ||
          options.testFilter !== undefined || typeof mutant.id !== "string" || !mutant.id) {
        invalid = true;
        return;
      }
      mutationId = mutant.id;
      invocation = sample();
    },
    nativeTask(event, task) {
      if (!invocation || completed || task?.type !== "test" ||
          !["elements", "elements (chromium)", "elements-touch", "elements-touch (chromium)"].includes(task.project) ||
          !task.id || event?.[0] !== task.id) return;
      const nativeFile = admittedPath(sandboxRoot, task.file, checkoutRoot !== sandboxRoot);
      if (nativeFile === undefined) return;
      const entered = monotonic();
      if (event[1] === "test-prepare" && ["run", "pass", "fail"].includes(task.state) &&
          Number.isSafeInteger(task.startTime)) firstEpoch = Math.min(firstEpoch ?? Infinity, task.startTime);
      if (!["elements", "elements (chromium)"].includes(task.project) ||
          nativeFile !== testFile || task.name !== testName ||
          task.line !== 20 || task.column !== 3) {
        serviceMs += monotonic() - entered;
        return;
      }
      if (event[1] === "test-prepare") {
        if (arrival || !["run", "pass", "fail"].includes(task.state) || !Number.isSafeInteger(task.startTime)) {
          invalid = true;
        } else {
          arrival = sample();
          startEpoch = task.startTime;
          nativeId = task.id;
        }
      } else if (event[1] === "test-finished") {
        if (!arrival || failed !== undefined || task.id !== nativeId || task.startTime !== startEpoch ||
            task.state !== "fail" || !isInvalidTag(task.error)) invalid = true;
        else failed = entered;
      }
      serviceMs += monotonic() - entered;
    },
    mutantFinished(result) {
      if (!invocation || completed) return undefined;
      completed = true;
      if (invalid || !arrival || failed === undefined || result?.status !== "killed" ||
          !Number.isSafeInteger(result.nrOfTests) || result.nrOfTests < 1) return undefined;
      return { clock, initStart, ready, invocation, arrival, failed, mutationId, startEpoch, firstEpoch,
        finished: monotonic(), testsCompleted: result.nrOfTests, serviceMs };
    },
  };
}

/** Consume the original Vitest TaskEventPack, not synthesized public ready callbacks. */
export function acceptTaskUpdates(observer, events, findTask) {
  if (!observer.isActive() || !Array.isArray(events)) return;
  for (const event of events) {
    if (!Array.isArray(event) || !["test-prepare", "test-finished"].includes(event[1])) continue;
    const task = findTask(event[0]);
    if (task?.type !== "test") continue;
    const names = [task.name];
    for (let suite = task.suite; suite && suite !== task.file && names.length < 32; suite = suite.suite) {
      names.unshift(suite.name);
    }
    observer.nativeTask(event, {
      id: task.id, type: task.type, project: task.file?.projectName, file: task.file?.filepath,
      name: names.join(" > "), line: task.location?.line, column: task.location?.column,
      state: task.result?.state, startTime: task.result?.startTime, error: task.result?.errors?.[0]?.message,
    });
  }
}

function boundStart(invocation, arrival, startEpoch) {
  if (![invocation, arrival].every((sample) =>
    Number.isSafeInteger(sample?.wall) && Number.isFinite(sample.before) &&
    Number.isFinite(sample.after) && sample.before <= sample.after && sample.after - sample.before <= 1)) return;
  const offsets = [invocation, arrival].flatMap(({ before, after, wall }) => [wall - before, wall - after]);
  const low = Math.min(...offsets);
  const high = Math.max(...offsets);
  if (high - low > maxOffsetDriftMs) return;
  const earliest = startEpoch - high - clockAllowanceMs;
  const latest = startEpoch - low + clockAllowanceMs;
  if (earliest < invocation.after || latest > arrival.before) return;
  return [earliest - invocation.after, latest - invocation.after];
}

/** Join the timed event to the separately authenticated fresh report before attributing it. */
export function reconcile(trace, report) {
  if (trace?.clock !== clock || typeof trace.mutationId !== "string" || !trace.mutationId ||
      !Number.isSafeInteger(trace.startEpoch)) return;
  const { initStart, ready, invocation, arrival, failed, finished, testsCompleted, serviceMs } = trace;
  const stages = [initStart, ready, invocation?.before, invocation?.after, arrival?.before, arrival?.after, failed, finished];
  if (!stages.every((stage, index) => Number.isFinite(stage) && stage >= (stages[index - 1] ?? 0)) ||
      finished - initStart > maxSpanMs || !Number.isFinite(serviceMs) || serviceMs < 0 ||
      serviceMs > finished - invocation.after || !Number.isSafeInteger(testsCompleted) || testsCompleted < 1) return;
  const invocationToTestStartMs = boundStart(invocation, arrival, trace.startEpoch);
  if (!invocationToTestStartMs || !Number.isSafeInteger(trace.firstEpoch) || trace.firstEpoch > trace.startEpoch) return;
  const firstNativePrepareMs = boundStart(invocation, arrival, trace.firstEpoch);
  if (!firstNativePrepareMs) return;
  const mutants = report?.files?.[file]?.mutants;
  const tests = report?.testFiles?.[testFile]?.tests;
  if (!Array.isArray(mutants) || !Array.isArray(tests)) return;
  const rows = mutants.filter((mutant) => sameMutant(mutant, 0));
  const cases = tests.filter((test) => test?.name === testName &&
    test.location?.start?.line === 20 && test.location.start.column === 3);
  const [mutant] = rows;
  const [test] = cases;
  if (rows.length !== 1 || cases.length !== 1 || mutant.id !== trace.mutationId ||
      mutant.status !== "Killed" || mutant.static !== true || mutant.testsCompleted !== testsCompleted ||
      !isInvalidTag(mutant.statusReason) || typeof test.id !== "string" || !test.id ||
      ![mutant.killedBy, mutant.coveredBy].every((ids) =>
        Array.isArray(ids) && ids.length === 1 && ids[0] === test.id)) return;
  return { workerInitMs: ready - initStart, readyToInvokeMs: invocation.before - ready,
    invocationToTestStartMs, firstNativePrepareMs,
    firstNativePrepareToRootMs: trace.startEpoch - trace.firstEpoch, failureEventToReturnMs: finished - failed, testsCompleted, serviceMs,
    originalRunId: 47400154833, originalMutantId: "6", originalTestId: "2054" };
}

const attached = new WeakSet();

function methodSlot(runner, prototype, name) {
  const own = Object.getOwnPropertyDescriptor(runner, name);
  const method = own ?? (prototype && Object.getOwnPropertyDescriptor(prototype, name));
  if (method?.writable !== true || typeof method.value !== "function" ||
      (own === undefined && !Object.isExtensible(runner))) return undefined;
  const flags = own ?? { configurable: true, enumerable: true, writable: true };
  return { stock: method.value, flags };
}

/** Prepare an opt-in attachment for a disposable copy of the exact locked runner. */
export function attachPinnedRunner(runner, { checkoutRoot = process.cwd(), sandboxRoot = checkoutRoot, save } = {}) {
  if (typeof runner !== "object" || runner === null || types.isProxy(runner) ||
      attached.has(runner) || typeof save !== "function") return false;
  const prototype = Object.getPrototypeOf(runner);
  if (types.isProxy(prototype)) return false;
  const ctx = Object.getOwnPropertyDescriptor(runner, "ctx") ??
    (prototype && Object.getOwnPropertyDescriptor(prototype, "ctx"));
  if (ctx && (!Object.hasOwn(ctx, "value") || ctx.value !== undefined)) return false;
  const initSlot = methodSlot(runner, prototype, "init");
  const mutationSlot = methodSlot(runner, prototype, "mutantRun");
  if (initSlot === undefined || mutationSlot === undefined) return false;

  const observer = createObserver({ checkoutRoot, sandboxRoot });
  const { stock: init } = initSlot;
  const { stock: mutantRun } = mutationSlot;
  let evidenceFailed = false;

  function observe(callback) {
    if (evidenceFailed) return undefined;
    try {
      return callback();
    } catch {
      evidenceFailed = true;
      return undefined;
    }
  }

  async function observeInit(...args) {
    observe(() => observer.initStarted());
    const result = await init.apply(this, args);
    observe(() => {
      observer.initFinished();
      if (Array.isArray(this.ctx?.reporters) && this.ctx.state?.idMap instanceof Map) {
        this.ctx.reporters.push({
          onTaskUpdate: (_packs, events) => {
            observe(() => acceptTaskUpdates(observer, events, (id) => this.ctx.state.idMap.get(id)));
          },
        });
      }
    });
    return result;
  }
  async function observeMutantRun(options) {
    let target = false;
    try {
      target = isTarget(options, checkoutRoot, sandboxRoot);
    } catch {
      evidenceFailed = true;
    }
    if (target) observe(() => observer.mutantStarted(options));
    const result = await mutantRun.call(this, options);
    if (target) {
      const trace = observe(() => observer.mutantFinished(result));
      try {
        // The sink publishes atomically on success. Its failure is separate from the stock result.
        void Promise.resolve(save(trace)).catch(() => { evidenceFailed = true; });
      } catch {
        evidenceFailed = true;
      }
    }
    return result;
  }
  // With ordinary non-proxy objects and both data slots proven writable, neither definition can call user code.
  Object.defineProperties(runner, {
    init: { ...initSlot.flags, value: observeInit },
    mutantRun: { ...mutationSlot.flags, value: observeMutantRun },
  });
  attached.add(runner);
  return true;
}
