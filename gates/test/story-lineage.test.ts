import { describe, expect, it } from "vitest";
import { projectLineage } from "../lib/story-lineage.ts";
import { assertionKey } from "../lib/test-evidence.ts";
import type { Assertion } from "../lib/test-evidence.ts";

const base = "a".repeat(40);
const red = "b".repeat(40);
const file = "test/a.test.ts";
const assertion = (text: string, test = "behavior"): Assertion => ({
  project: "unit", file, test, source: { text, occurrence: 1, line: 2 },
});
const before = assertion("expect(value).toBe(1)");
const after = assertion("expect(value).toStrictEqual(1)");
const extra = assertion("expect(other).toBe(2)", "extra");
const testFiles = [{ path: file, blob: "c".repeat(40) }];
const context = { phase: 2, base, reds: [{ label: "phase", sha: red, assertions: [before] }], testFiles, scaffold: true };
const descriptor = {
  schema: "ocelle-tdd-lineage/v1", phase: 2, base, redCommits: [{ label: "phase", sha: red }], testFiles,
  mappings: [{ label: "phase", from: assertionKey(before), to: after, reason: "stronger equality" }],
  additional: [{ lane: "base", assertion: extra, reason: "contract negative control" }],
};
describe("post-red assertion lineage", () => {
  it("preserves historical identities, projects exact per-lane and final head assertions, and enumerates review coverage", () => {
    const result = projectLineage(descriptor, context);
    expect(result.byLane.base).toEqual([after, extra]);
    expect(result.byLane.scaffold).toEqual([after]);
    expect(result.head).toEqual([after, extra]);
    expect(result.reviewIds).toEqual(["mapping:phase:0", "additional:base:0", "file:test/a.test.ts"]);
    const fix = { label: "fix-1", sha: "d".repeat(40), assertions: [extra] };
    const fixes = projectLineage({ ...descriptor, redCommits: [...descriptor.redCommits, { label: fix.label, sha: fix.sha }] },
      { ...context, reds: [...context.reds, fix] });
    expect(fixes.byLane["fix-1"]).toEqual([extra]);
    expect(fixes.head).toEqual([after, extra]);
  });
  it("retains unmapped historical assertions, even when another failure is declared", () => {
    expect(projectLineage({ ...descriptor, mappings: [] }, context).byLane.base).toEqual([before, extra]);
  });
  it.each([
    { schema: "unknown" }, { phase: 3 }, { base: red }, { redCommits: [] }, { testFiles: [] },
    { mappings: [], additional: [] },
    { mappings: [{ ...descriptor.mappings[0], from: "unknown" }] },
    { mappings: [{ ...descriptor.mappings[0], reason: "" }] },
    { mappings: [...descriptor.mappings, ...descriptor.mappings] },
    { additional: [{ ...descriptor.additional[0], lane: "unknown" }] },
    { additional: [{ ...descriptor.additional[0], assertion: after }] },
    { additional: [{ ...descriptor.additional[0], reason: " " }] },
    { additional: [{ ...descriptor.additional[0], assertion: { ...extra, file: "unselected.test.ts" } }] },
  ])("rejects malformed or mismatched descriptor %j", (change) => {
    expect(() => projectLineage({ ...descriptor, ...change }, context)).toThrow("post-red lineage");
  });
  it("rejects a scaffold-only declaration when there is no scaffold and rejects a red without actual assertions", () => {
    expect(() => projectLineage({ ...descriptor, additional: [{ ...descriptor.additional[0], lane: "scaffold" }] },
      { ...context, scaffold: false })).toThrow("post-red lineage");
    expect(() => projectLineage(descriptor, { ...context, reds: [{ label: "phase", sha: red, assertions: [] }] })).toThrow("historical assertion");
  });
  it("rejects collapse of different original obligations into one assertion", () => {
    const another = assertion("expect(value).toBeDefined()", "another");
    expect(() => projectLineage({ ...descriptor, mappings: [...descriptor.mappings,
      { label: "phase", from: assertionKey(another), to: after, reason: "unrelated replacement" }] },
      { ...context, reds: [{ label: "phase", sha: red, assertions: [before, another] }] })).toThrow("collapsed");
  });
});
