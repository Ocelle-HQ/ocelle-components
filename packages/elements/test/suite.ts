// Shared support for the in-process component test files (076 phase 8 round 5: the duplication extraction behind the
// SonarCloud new-code condition). Each helper is behaviour-identical to the block it replaces in the test files.
import { afterEach, beforeEach } from "vitest";
import { commands } from "vitest/browser";
import { inProcessDriver } from "./in-process.ts";

/** Creates the in-process driver and resets the viewport and the media emulation around every body of this file. */
export function inProcessSuite() {
  const driver = inProcessDriver();
  beforeEach(async () => {
    await driver.viewport(1280, 800);
  });
  afterEach(async () => {
    await commands.emulateForcedColors("none");
    await commands.emulateReducedMotion("no-preference");
  });
  return driver;
}

/** Returns the element the query found, and fails the test when it found nothing. */
export function required<T>(target: T | null | undefined): T {
  if (target === null || target === undefined) throw new Error("Expected mounted element");
  return target;
}

/** The ARIA role axe-core's internals read for the element matched by `selector`, or `"no internals"` when it keeps none. */
export function axeInternalsRole(selector: string): unknown {
  const element = document.getElementById(selector) ?? document.querySelector(selector);
  const key = element === null ? undefined : Object.getOwnPropertySymbols(element).find((symbol) => symbol.description === "internals");
  return key === undefined ? "no internals" : ((element as unknown as Record<symbol, ElementInternals>)[key]?.role ?? null);
}

/** Starts recording window error events and console.error calls; `stop()` removes the listener and restores the console. */
export function recordLoopErrors(): { recorded: string[]; stop: () => void } {
  const recorded: string[] = [];
  const onError = (event: ErrorEvent): void => {
    recorded.push(`error: ${event.message}`);
  };
  const original = console.error;
  console.error = (...args: unknown[]): void => {
    recorded.push(`console.error: ${args.map(String).join(" ")}`);
    original(...args);
  };
  window.addEventListener("error", onError, true);
  return {
    recorded,
    stop: () => {
      window.removeEventListener("error", onError, true);
      console.error = original;
    },
  };
}
