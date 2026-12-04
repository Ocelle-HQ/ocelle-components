import { performance } from "node:perf_hooks";
import { acceptTaskUpdates, createObserver } from "./trace.mjs";
const count = 4202;
const events = Array.from({ length: count }, (_value, index) => [
  [String(index), "test-prepare"], [String(index), "test-finished"],
]).flat();
const file = { projectName: "elements (chromium)", filepath: "packages/elements/test/fixture.test.ts" };
const fixture = { type: "test", name: "fixture", file, location: { line: 1, column: 1 },
  result: { state: "pass", startTime: Date.now() } };
const activeMutant = {
  id: "6", fileName: "packages/elements/src/ocelle-button.ts", mutatorName: "StringLiteral", replacement: '""',
  location: { start: { line: 667, column: 7 }, end: { line: 667, column: 22 } },
};
function arm(active) {
  const carrier = createObserver();
  carrier.initStarted();
  carrier.initFinished();
  if (active) carrier.mutantStarted({ activeMutant, mutantActivation: "static" });
  const start = performance.now();
  acceptTaskUpdates(carrier, events, (id) => ({ ...fixture, id }));
  return performance.now() - start;
}
for (let index = 0; index < 10; index++) { arm(false); arm(true); }
const pairs = Array.from({ length: 41 }, (_value, index) => {
  if (index % 2 === 0) { const idle = arm(false); return arm(true) - idle; }
  const active = arm(true);
  return active - arm(false);
}).sort((left, right) => left - right);
console.log(JSON.stringify({ pairs: pairs.length, events: events.length, medianMs: pairs[20], p95Ms: pairs[38],
  maxMs: pairs.at(-1), node: process.version }));
