import { expect } from "vitest";
import { dialogScenarios, motionBase } from "./dialog.ts";
import type { Act, DialogScenario } from "./dialog.ts";
import { drawerScenarios } from "./drawer.ts";
import type { AnimationRecord, Driver, InPage } from "./driver.ts";
import type { Probe } from "./probe.ts";

const rowName = "Rapid toggle during the entry, motion on: open false and true in one task: the dialog stays shown, no event, the entry animation runs on (FR-014, R-06)";
const toggle = JSON.stringify({ op: "seq", ops: [
  { op: "set", id: "dlg", name: "open", value: false }, { op: "set", id: "dlg", name: "open", value: true },
] } satisfies Act);

export const entryToggleRows = ([["dialog", dialogScenarios], ["drawer", drawerScenarios]] as const).map(([kind, scenarios]) => {
  const row = scenarios.find(({ name }) => name === rowName);
  if (row === undefined) throw new Error(`Missing the original ${kind} rapid-toggle scenario`);
  return { kind, row };
});

interface Sample {
  readonly state: AnimationPlayState;
  readonly elapsed: number | null;
  readonly at: number;
}

interface Trace {
  readonly before: Sample;
  readonly after: Sample;
  readonly finished: Sample;
  readonly running: AnimationRecord;
}

/** Runs the original open and stand-in toggle with the event recorder already armed, all inside the page. */
async function traceEntryToggle(command: string): Promise<Trace> {
  const host = document.getElementById("dlg") as (HTMLElement & { readonly updateComplete: Promise<unknown> }) | null;
  const standIn = document.getElementById("act");
  if (host === null || standIn === null || host.hasAttribute("open")) throw new Error("Expected the closed overlay and original command stand-in");
  const deadline = performance.now() + 1000;
  const within = async <T>(promise: Promise<T>, stage: string): Promise<T> => {
    let timer: number | undefined;
    try {
      return await Promise.race([promise, new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error(`${stage} did not settle within 1,000 ms of opening`)), Math.max(0, deadline - performance.now()));
      })]);
    } finally {
      window.clearTimeout(timer);
    }
  };
  host.setAttribute("open", "");
  await within(host.updateComplete, "initial overlay update");
  const panel = host.shadowRoot?.querySelector("dialog");
  if (panel == null) throw new Error("Missing the inner dialog after opening");
  const [entry, ...others] = panel.getAnimations();
  if (entry === undefined || others.length > 0 || !(entry.effect instanceof KeyframeEffect)) throw new Error("Expected one native entry animation");
  await within(entry.ready, "native entry start");
  const sample = (): Sample => ({ state: entry.playState, elapsed: entry.currentTime === null ? null : Number(entry.currentTime), at: performance.now() });
  const before = sample();
  if (before.state !== "running" || !panel.getAnimations().includes(entry)) throw new Error("The native entry was not running before the toggle");

  standIn.setAttribute("do", command);
  await within(host.updateComplete, "rapid-toggle overlay update");
  const after = sample();
  const [current, ...extra] = panel.getAnimations();
  if (current !== entry || extra.length > 0 || after.state !== "running") throw new Error("The original entry stopped running after the toggle update");
  const probe = (globalThis as unknown as { ocelleProbe?: Probe }).ocelleProbe;
  const running = probe?.animations("dlg", "dialog")[0];
  if (running === undefined) throw new Error("The page probe did not read the live native keyframes");

  await within(entry.finished, "natural entry finish");
  const finished = sample();
  if (finished.state !== "finished" || panel.getAnimations().includes(entry)) throw new Error("The original entry did not finish and leave the panel's animations");
  return { before, after, finished, running };
}

export async function runEntryToggleWitness(driver: Driver, inPage: InPage, row: DialogScenario): Promise<unknown> {
  let deferredOpen = false;
  let trace: Trace | undefined;
  const adapter: Driver = {
    ...driver,
    setAttribute: async (id, name, value) => {
      if (id === "dlg" && name === "open" && value === "") {
        if (deferredOpen) throw new Error("The original row requested opening twice before the toggle");
        deferredOpen = true;
      } else if (id === "act" && name === "do" && value === toggle) {
        if (!deferredOpen || trace !== undefined) throw new Error("The original toggle did not follow exactly one deferred open");
        trace = await inPage(traceEntryToggle, value);
      } else await driver.setAttribute(id, name, value);
    },
  };
  const observed = await row.run(adapter);
  if (trace === undefined) throw new Error("The original row did not run the page-local continuity control");
  const { entry: expected, ...expectedState } = row.expected as { entry: unknown };
  const { entry: legacy, ...observedState } = observed as { entry: unknown };
  expect([trace.before.state, trace.after.state, trace.finished.state]).toEqual(["running", "running", "finished"]);
  expect(trace.after.at).toBeGreaterThanOrEqual(trace.before.at);
  expect(trace.finished.at).toBeGreaterThan(trace.after.at);
  expect(trace.finished.elapsed).toBe(motionBase);
  expect(trace.running.duration).toBe(motionBase);
  expect([{ running: trace.running.playState === "running", keyframes: trace.running.keyframes }]).toEqual(expected);
  expect(legacy).toEqual([]);
  expect(observedState).toEqual(expectedState);
  return observed;
}
