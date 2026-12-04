import { expect } from "vitest";
import { dialogScenarios, motionBase } from "./dialog.ts";
import type { Act, DialogScenario, EntryToggleObservation } from "./dialog.ts";
import { drawerScenarios } from "./drawer.ts";
import type { Driver, InPage } from "./driver.ts";

const rowName = "Rapid toggle during the entry, motion on: open false and true in one task: the dialog stays shown, no event, the entry animation runs on (FR-014, R-06)";
const toggle = { op: "entry-toggle", id: "dlg" } as const satisfies Act;

export const entryToggleRows = ([["dialog", dialogScenarios], ["drawer", drawerScenarios]] as const).map(([kind, scenarios]) => {
  const row = scenarios.find(({ name }) => name === rowName);
  if (row === undefined) throw new Error(`Missing the original ${kind} rapid-toggle scenario`);
  return { kind, row };
});

export async function runEntryToggleWitness(driver: Driver, inPage: InPage, row: DialogScenario): Promise<unknown> {
  let trace: EntryToggleObservation | undefined;
  const adapter: Driver = {
    ...driver,
    setAttribute: async (id, name, value) => {
      const command = id === "act" && name === "do" && value === JSON.stringify(toggle)
        ? JSON.stringify({ ...toggle, waitForFinish: true } satisfies Act)
        : value;
      await driver.setAttribute(id, name, command);
    },
    attribute: async (id, name) => {
      const value = await driver.attribute(id, name);
      if (id === "act" && name === "data-entry-toggle" && value !== null) {
        trace = (JSON.parse(value) as { result?: EntryToggleObservation }).result;
      }
      return value;
    },
  };
  const observed = await row.run(adapter);
  const finished = trace?.finished;
  if (trace === undefined || finished === undefined) throw new Error("The original row did not return the delayed page observation");
  const { entry: expected } = row.expected as { entry: unknown };
  expect([trace.before.playState, trace.after.playState, finished.playState]).toEqual(["running", "running", "finished"]);
  expect(trace.after.at).toBeGreaterThanOrEqual(trace.before.at);
  expect(finished.at).toBeGreaterThan(trace.after.at);
  expect(finished.elapsed).toBe(motionBase);
  expect(trace.duration).toBe(motionBase);
  expect(trace.entry).toEqual(expected);
  expect(await inPage((id) => {
    const panel = document.getElementById(id)?.shadowRoot?.querySelector("dialog");
    if (panel == null) throw new Error("Missing the inner dialog for the historical late read");
    return panel.getAnimations().length;
  }, "dlg")).toBe(0);
  expect(await driver.ownAnimations("dlg", "dialog")).toEqual([]);
  return observed;
}
