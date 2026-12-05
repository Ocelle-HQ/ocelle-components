import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { admitPlan, initialTiming, publicMutants, validateNativeReport, verifyTerminal } from "../bin/issue-95-t029-stock.mjs";

const source = "packages/elements/src/workflow-canvas-custom-clip.ts";
const mutant = {
  path: source,
  location: { start: { line: 700, column: 8 }, end: { line: 700, column: 24 } },
  mutatorName: "ConditionalExpression",
  replacement: "untrusted diagnostic payload",
  status: "Survived",
  static: false,
  coveredBy: [{ file: "/private/test", name: "untrusted diagnostic test" }],
  statusReason: "private process detail",
};

test("projects exact T029 spans and statuses without copying raw process values", () => {
  const [projected] = publicMutants([mutant]);
  assert.deepEqual(Object.keys(projected), [
    "start", "end", "mutator", "status", "replacementSha256", "static", "coverCount", "coverageSha256",
  ]);
  assert.equal(projected.status, "Survived");
  assert.match(projected.replacementSha256, /^[0-9a-f]{64}$/);
  assert.match(projected.coverageSha256, /^[0-9a-f]{64}$/);
  assert.equal(projected.coverCount, 1);
  assert.doesNotMatch(JSON.stringify(projected), /untrusted|private/);
});

test("fails closed on wrong source, status, mutator or range", () => {
  for (const invalid of [
    { ...mutant, path: "other.ts" },
    { ...mutant, status: "Pending" },
    { ...mutant, mutatorName: "UnknownMutation" },
    { ...mutant, location: { ...mutant.location, end: { line: 721, column: 0 } } },
  ]) assert.throws(() => publicMutants([invalid]));
});

test("requires a single bounded successful initial-test diagnostic", () => {
  const line = "mutation: initial test run (stryker.elements.config.json): passed; 1200 tests; 1985000 ms";
  assert.deepEqual(initialTiming(line + "\n"), { tests: 1200, elapsedMs: 1985000 });
  assert.throws(() => initialTiming(line + "\n" + line));
  assert.throws(() => initialTiming(line.replace("1985000", "2700001")));
  assert.throws(() => initialTiming("private diagnostic"));
});

test("rejects substitute plan bytes and accepts exact retained plan when supplied", () => {
  assert.throws(() => admitPlan(Buffer.from("[]"), Buffer.alloc(0)));
  const proof = process.env.OCELLE_T029_PLAN_FIXTURE;
  if (proof !== undefined) {
    const plan = readFileSync(proof + ".json");
    const diagnostic = readFileSync(proof + ".stderr");
    admitPlan(plan, diagnostic);
    assert.throws(() => admitPlan(Buffer.concat([plan, Buffer.from(" ")]), diagnostic));
    assert.throws(() => admitPlan(plan, Buffer.concat([diagnostic, Buffer.from(" ")])));
  }
});

test("binds the native report to the exact root, effective config, source and unique IDs", () => {
  const root = "/fixed/payload";
  const sourceBytes = Buffer.from("exact source\n");
  const report = {
    projectRoot: root, schemaVersion: "1.0", framework: { name: "StrykerJS", version: "10.1.1" },
    thresholds: { high: 100, low: 100, break: 100 },
    config: {
      configFile: "stryker.elements.config.json", mutate: [source + ":691-720"], testRunner: "vitest",
      vitest: { configFile: "vitest.mutation.elements.config.ts", related: false },
      coverageAnalysis: "perTest", concurrency: 8, checkers: ["typescript"], tsconfigFile: "tsconfig.json",
      dryRunOnly: false, dryRunTimeoutMinutes: 45, incremental: false, inPlace: false, ignoreStatic: false,
      testFiles: [], reporters: ["json", "clear-text"], thresholds: { high: 100, low: 100, break: 100 },
      jsonReporter: { fileName: root + "/reports/mutation/.gate-aBc123/report.json" },
    },
    files: { [source]: { language: "typescript", source: sourceBytes.toString(), mutants: [{ id: "0" }] } },
  };
  assert.deepEqual(validateNativeReport(report, root, sourceBytes), ["0"]);
  assert.throws(() => validateNativeReport(report, root + "-other", sourceBytes));
  assert.throws(() => validateNativeReport(report, root, Buffer.from("other source")));
  for (const [key, value] of Object.entries({
    mutate: [source + ":690-720"], coverageAnalysis: "all", concurrency: 7, checkers: [],
    dryRunTimeoutMinutes: 44, dryRunOnly: true, jsonReporter: { fileName: root + "/reports/mutation/report.json" },
  })) assert.throws(() => validateNativeReport({ ...report, config: { ...report.config, [key]: value } }, root, sourceBytes));
  assert.throws(() => validateNativeReport({
    ...report, files: { ...report.files, "unexpected-file.ts": { mutants: [] } },
  }, root, sourceBytes));
  assert.throws(() => validateNativeReport({
    ...report, files: { [source]: { ...report.files[source], mutants: [{ id: "0" }, { id: "0" }] } },
  }, root, sourceBytes));
});

test("reconciles one exact terminal line with both successful and blocking classifications", () => {
  const scan = { findings: [], records: [] };
  const clean = { mutants: 2, findings: [], timeouts: [], compileErrors: [{}], zeroEntries: [] };
  const green = "mutation: 2 mutants on the changed lines of 1 file, none survived; 0 timeouts, 1 compile error, 0 zero-mutant entries; 0 equivalent records\n";
  const red = "mutation: 1 finding in 1 changed file (2 mutants on changed lines; 0 timeouts, 1 compile error, 0 zero-mutant entries)\n";
  assert.doesNotThrow(() => verifyTerminal(green, 0, clean, scan));
  assert.doesNotThrow(() => verifyTerminal(red, 1, { ...clean, findings: [{}] }, scan));
  assert.throws(() => verifyTerminal(green, 1, clean, scan));
  assert.throws(() => verifyTerminal(green + green, 0, clean, scan));
  assert.throws(() => verifyTerminal(green.replace("1 compile error", "0 compile errors"), 0, clean, scan));
});
