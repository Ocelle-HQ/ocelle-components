import { realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { types } from "node:util";
import { attachPinnedRunner } from "./trace.mjs";

function canonicalRoot(path) {
  return typeof path === "string" && isAbsolute(path) && resolve(path) === path &&
    realpathSync(path) === path && statSync(path).isDirectory();
}

function admitRoots(binding) {
  if (binding === undefined) return false;
  const { checkoutRoot, sandboxRoot, save } = binding;
  return typeof save === "function" && canonicalRoot(checkoutRoot) && canonicalRoot(sandboxRoot) &&
    checkoutRoot !== sandboxRoot && dirname(sandboxRoot) === join(checkoutRoot, ".stryker-tmp") &&
    /^sandbox-[a-zA-Z0-9_-]+$/u.test(basename(sandboxRoot)) && process.cwd() === sandboxRoot;
}

function pendingRunner(worker, workerPrototype, adapterPrototype) {
  if (types.isProxy(worker) || Object.getPrototypeOf(worker) !== workerPrototype) return undefined;
  const runner = Object.getOwnPropertyDescriptor(worker, "underlyingTestRunner")?.value;
  if (!runner || types.isProxy(runner) || Object.getPrototypeOf(runner) !== adapterPrototype) return undefined;
  const ctx = Object.getOwnPropertyDescriptor(runner, "ctx");
  return ctx && Object.hasOwn(ctx, "value") && ctx.value === undefined ? runner : undefined;
}

/** Only an independently admitted launcher can supply the canonical classes and live worker binding. */
export function installPinnedWorkerInit({ Worker, Adapter, originalInit, admit, attach = attachPinnedRunner }) {
  const workerPrototype = Worker.prototype;
  const adapterPrototype = Adapter.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(workerPrototype, "init");
  if (typeof originalInit !== "function" || descriptor?.value !== originalInit ||
      descriptor.writable !== true || typeof admit !== "function") return false;

  function init(...args) {
    try {
      const runner = pendingRunner(this, workerPrototype, adapterPrototype);
      if (runner !== undefined) {
        const binding = admit(this, runner);
        if (admitRoots(binding) && pendingRunner(this, workerPrototype, adapterPrototype) === runner) {
          attach(runner, binding);
        }
      }
    } catch {
      // An unavailable attachment cannot alter the stock init invocation or its promise.
    }
    return Reflect.apply(originalInit, this, args);
  }

  Object.defineProperty(workerPrototype, "init", { ...descriptor, value: init });
  return true;
}
