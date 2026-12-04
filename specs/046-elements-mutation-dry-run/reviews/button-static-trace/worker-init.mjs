import { realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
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

/** Only an independently admitted launcher can supply the canonical classes and live worker binding. */
export function installPinnedWorkerInit({ Worker, Adapter, originalInit, admit, attach = attachPinnedRunner }) {
  const workerPrototype = Worker.prototype;
  const adapterPrototype = Adapter.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(workerPrototype, "init");
  if (typeof originalInit !== "function" || descriptor?.value !== originalInit ||
      descriptor.writable !== true || typeof admit !== "function") return false;

  function init(...args) {
    try {
      if (Object.getPrototypeOf(this) === workerPrototype) {
        const runner = Object.getOwnPropertyDescriptor(this, "underlyingTestRunner")?.value;
        const ctx = runner && Object.getOwnPropertyDescriptor(runner, "ctx");
        if (runner && Object.getPrototypeOf(runner) === adapterPrototype && ctx && Object.hasOwn(ctx, "value") &&
            ctx.value === undefined) {
          const binding = admit(this, runner);
          if (admitRoots(binding)) attach(runner, binding);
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
