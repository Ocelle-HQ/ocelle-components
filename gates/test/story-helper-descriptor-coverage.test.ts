import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { composeTestHelperOverlay, testHelperDeclarations } from "../lib/story-test-overlay.ts";
import type { TestHelperDeclaration } from "../lib/story-test-overlay.ts";

const declaration = {
  label: "phase",
  path: "gates/test/offset.test.ts",
  helpers: ["settledOffset", "$baselineΔ", "_paint2"],
  producerBlob: "a".repeat(40),
  finalBlob: "b".repeat(40),
  effectiveBlob: "c".repeat(40),
} satisfies TestHelperDeclaration;
const fix = {
  label: "fix-12",
  path: "gates/test/paint.spec.ts",
  helpers: ["paintFrame"],
  producerBlob: "d".repeat(64),
  finalBlob: "e".repeat(64),
  effectiveBlob: "f".repeat(64),
} satisfies TestHelperDeclaration;

const malformedEntries = new Error("expected version 1 and exact test helper entries");

describe("committed test helper declarations", () => {
  it("preserves complete ordinary phase and multi-digit fix declarations in order", () => {
    const data = { version: 1, entries: [declaration, fix] };
    expect(testHelperDeclarations(JSON.stringify(data))).toEqual([declaration, fix]);
  });

  it("reports invalid JSON before evaluating the declaration envelope", () => {
    expect(() => testHelperDeclarations('{"version":1,"entries":[')).toThrow(new Error("expected valid test helper JSON"));
  });

  it.each([
    { name: "null", value: null },
    { name: "an array", value: [1, [declaration]] },
    { name: "a scalar", value: 1 },
    { name: "an extra envelope field", value: { version: 1, entries: [declaration], note: "ordinary replay" } },
    { name: "a missing version", value: { entries: [declaration] } },
    { name: "an unsupported version", value: { version: 2, entries: [declaration] } },
    { name: "an object in place of the entries", value: { version: 1, entries: declaration } },
    { name: "an empty entries array", value: { version: 1, entries: [] } },
  ])("rejects $name at the envelope", ({ value }) => {
    expect(() => testHelperDeclarations(JSON.stringify(value))).toThrow(malformedEntries);
  });

  it.each([
    { name: "a null entry", entry: null },
    { name: "an array entry", entry: Object.values(declaration) },
    { name: "a scalar entry", entry: false },
    { name: "an extra declaration field", entry: { ...declaration, note: "ordinary replay" } },
    { name: "an omitted path", entry: { ...declaration, path: undefined } },
    { name: "a numeric path", entry: { ...declaration, path: 3 } },
    { name: "a non-string label", entry: { ...declaration, label: 1 } },
    { name: "text before a phase label", entry: { ...declaration, label: "daily-phase" } },
    { name: "text after a phase label", entry: { ...declaration, label: "phase-next" } },
    { name: "a nonnumeric fix label", entry: { ...declaration, label: "fix-next" } },
    { name: "a string in place of the helpers", entry: { ...declaration, helpers: "settledOffset" } },
    { name: "an empty helpers array", entry: { ...declaration, helpers: [] } },
    { name: "a non-string second helper", entry: { ...declaration, helpers: ["settledOffset", 2] } },
    { name: "an invalid second helper name", entry: { ...declaration, helpers: ["settledOffset", "2paint"] } },
    { name: "an invalid producer blob", entry: { ...declaration, producerBlob: "a".repeat(39) } },
    { name: "an invalid final blob", entry: { ...declaration, finalBlob: "B".repeat(40) } },
    { name: "an invalid effective blob", entry: { ...declaration, effectiveBlob: "g".repeat(40) } },
  ])("rejects $name alongside one accepted entry", ({ entry }) => {
    expect(() => testHelperDeclarations(JSON.stringify({ version: 1, entries: [fix, entry] }))).toThrow(malformedEntries);
  });
});

const assertion = 'expect($baselineΔ("  menu  ")).resolves.toBe("menu");';
const original = `const setting = "original";
async function $baselineΔ(value: string): Promise<string> {
  const offset = value.trim();
  return offset;
}
${assertion}
`;
const final = `const setting = "current";
async function $baselineΔ(value: string): Promise<string> {
  return value.trimEnd();
}
${assertion}
`;
const effective = `const setting = "current";
async function $baselineΔ(value: string): Promise<string> {
  const offset = value.trim();
  return offset;
}
${assertion}
`;

function composeDeclaredHelper(candidate: string) {
  const root = mkdtempSync(join(tmpdir(), "story-helper-descriptor-"));
  const path = declaration.path;
  const git = (args: readonly string[], input?: string) => execFileSync("git", [
    "-c", "user.name=Replay fixture", "-c", "user.email=replay-fixture@example.com", "-c", "commit.gpgsign=false",
    ...args,
  ], { cwd: root, encoding: "utf8", input });
  const commit = (contents: string, message: string) => {
    writeFileSync(join(root, path), contents);
    git(["add", "--", path]);
    git(["commit", "--quiet", "-s", "-m", message]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  try {
    git(["init", "--quiet"]);
    mkdirSync(join(root, dirname(path)), { recursive: true });
    const producer = commit(original, "historical witness");
    const head = commit(candidate, "current witness");
    const entry = {
      label: fix.label, path, helpers: ["$baselineΔ"],
      producerBlob: git(["rev-parse", `${producer}:${path}`]).trim(),
      finalBlob: git(["rev-parse", `${head}:${path}`]).trim(),
      effectiveBlob: git(["hash-object", "--stdin"], effective).trim(),
    };
    const [parsed] = testHelperDeclarations(JSON.stringify({ version: 1, entries: [entry] }));
    if (parsed === undefined) throw new Error("fixture declaration was not returned");
    const { overlay } = composeTestHelperOverlay(ts, parsed, producer, head, git,
      [{ line: 6, text: assertion, occurrence: 1 }], []);
    return { overlay, expected: { ...entry, producer, contents: effective } };
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

describe("declared TypeScript helper boundary", () => {
  it("keeps the typed async signature and candidate context around the historical body", () => {
    const { overlay, expected } = composeDeclaredHelper(final);
    expect(overlay).toEqual(expected);
  });

  it("refuses a change to the typed parameter in the same declared helper", () => {
    const changedSignature = final.replace("value: string", 'value: "  menu  "');
    expect(() => composeDeclaredHelper(changedSignature)).toThrow(
      new Error("expected the same declaration and a changed body for $baselineΔ"),
    );
  });
});
