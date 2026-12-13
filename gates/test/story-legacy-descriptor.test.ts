import { describe, expect, it } from "vitest";
import { resolveLegacyInputs } from "../lib/story-legacy-inputs.ts";
import type { CommittedLegacyFile } from "../lib/story-legacy-inputs.ts";

const base = "a".repeat(40);
const producer = "b".repeat(40);
const candidate = "c".repeat(40);
const pins = { base, replayBase: base, producer, candidate };
const root = "packages/elements/test";
const first = `${root}/entry.test.ts`;
const second = `${root}/browser/entry.spec.ts`;
const scope = `${first}\n${second}`;
const observer = { path: `${root}/scenarios/dialog.ts`, producerBlob: "1".repeat(40), finalBlob: "2".repeat(40) };
const adapter = { path: `${root}/scenarios/adapter.ts`, producerBlob: "3".repeat(40), finalBlob: "4".repeat(40) };

function file(contents: string): CommittedLegacyFile {
  return { contents, mode: "100644", id: "d".repeat(40) };
}

function descriptor(support: readonly unknown[]): string {
  return JSON.stringify({ version: 1, support });
}

const valid = descriptor([observer, adapter]);

function read(text: string, witnesses = scope) {
  return resolveLegacyInputs(() => { throw new Error("unexpected Git lookup"); }, pins, file(text), file(witnesses));
}

describe("legacy replay support declaration", () => {
  it("distinguishes malformed JSON from an invalid declaration", () => {
    expect(() => read("{")).toThrow("expected valid legacy replay JSON");
  });

  it.each([
    ["null", null],
    ["a non-object", "version"],
    ["an array", [1, [observer, adapter]]],
    ["an unsupported version", { version: 2, support: [observer, adapter] }],
    ["an additional instruction", { version: 1, support: [observer, adapter], command: "ignored" }],
    ["an array-like object", { version: 1, support: { 0: observer, 1: adapter, length: 2 } }],
    ["one entry", { version: 1, support: [observer] }],
    ["three entries", { version: 1, support: [observer, adapter, observer] }],
  ])("refuses %s before looking up blobs", (_name, input) => {
    expect(() => read(JSON.stringify(input))).toThrow("expected version 1 and exactly two legacy support entries");
  });

  it.each([
    ["a null first entry", [null, adapter]],
    ["a null second entry", [observer, null]],
    ["a duplicate path", [observer, { ...adapter, path: observer.path }]],
    ["an extra field", [{ ...observer, mode: "100644" }, adapter]],
    ["a coercible path", [observer, { ...adapter, path: [adapter.path] }]],
    ["a parent segment", [{ ...observer, path: `${root}/scenarios/../dialog.ts` }, adapter]],
    ["a coercible producer ID", [{ ...observer, producerBlob: [observer.producerBlob] }, adapter]],
    ["a short producer ID", [{ ...observer, producerBlob: "abc" }, adapter]],
    ["a coercible final ID", [observer, { ...adapter, finalBlob: [adapter.finalBlob] }]],
    ["a non-hexadecimal final ID", [observer, { ...adapter, finalBlob: "g".repeat(40) }]],
  ] as const)("refuses %s with a support-specific diagnostic", (_name, entries) => {
    expect(() => read(descriptor(entries))).toThrow("expected two distinct legacy support paths with exact producer and final blob IDs");
  });

  it.each(["observer.test.mjs", "observer.spec.ctsx", "observer.ts.json", "observer.txt"])(
    "refuses %s as scenario support", (name) => {
      const path = `${root}/scenarios/${name}`;
      expect(() => read(descriptor([{ ...observer, path }, adapter]))).toThrow(
        `expected non-runnable scenario support in the witness package at ${path}`,
      );
    },
  );
});

describe("legacy producer scope", () => {
  it.each([
    ["a blank scope", "  \n# no files"],
    ["a single witness", first],
    ["a third witness", `${scope}\n${root}/third.test.ts`],
    ["a duplicate witness", `${first}\n${first}`],
    ["a nested package root", `nested/${scope}`],
    ["a second package", `${first}\npackages/other/test/entry.test.ts`],
    ["a nonliteral path", `${first}\n${root}/../entry.test.ts`],
    ["a non-runnable script", `${first}\n${root}/entry.ts`],
    ["a test suffix followed by more text", `${first}\n${root}/entry.test.ts.bak`],
  ] as const)("rejects %s even when the support pair is valid", (_name, witnesses) => {
    expect(() => read(valid, witnesses)).toThrow("test-scope.txt must name exactly two distinct ordinary test files in the same package");
  });

  it("retains the declared order across comments, whitespace and mixed module extensions", () => {
    const paths = [`${root}/browser/entry.spec.cjsx`, `${root}/entry.test.mts`] as const;
    const witnesses = file(`  # paired registrations\r\n  ${paths[0]}  \n\n\t${paths[1]}\n`);
    const support = [
      { ...observer, path: `${root}/scenarios/dialog.mtsx` },
      { ...adapter, path: `${root}/scenarios/adapter.cjs` },
    ];
    const git = (args: readonly string[]): string => {
      if (args[0] === "rev-parse") return base;
      const entry = support.find(({ path }) => args.at(-1) === `:(literal)${path}`);
      if (entry === undefined) throw new Error("unexpected support path");
      if (args[3] === base && entry.producerBlob === adapter.producerBlob) return "";
      const blob = args[3] === candidate ? entry.finalBlob : entry.producerBlob;
      return `100644 blob ${blob}\t${entry.path}\0`;
    };
    const inputs = resolveLegacyInputs(git, pins, file(descriptor(support)), witnesses);
    expect(inputs.witnessPaths).toEqual(paths);
    expect(inputs.support.map(({ path }) => path)).toEqual(support.map(({ path }) => path));
  });
});
