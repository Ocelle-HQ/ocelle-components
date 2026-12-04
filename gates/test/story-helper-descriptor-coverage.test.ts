import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { checkPhase } from "../bin/story-evidence.ts";
import type { PhaseTools } from "../bin/story-evidence.ts";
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

const feature = "specs/001-descriptor";
const phaseDir = `${feature}/reviews/phase-1`;
const descriptor = "replay-test-helpers.json";
const ledger = "red-commits";
const scopeFile = "test-scope.txt";
const diagnostic = "working file cannot be read";

interface DescriptorCase {
  readonly adapter?: "native" | "legacy";
  readonly committedEntry?: "absent" | "bad-json" | "missing-label";
  readonly committedLedger?: "absent" | "abbreviated";
  readonly exemption?: boolean;
  readonly workingFile?: string;
  readonly workingState?: "edited" | "unreadable" | "removed";
}

async function checkDescriptor({
  adapter = "native", committedEntry, committedLedger, exemption, workingFile, workingState,
}: DescriptorCase = {}) {
  const root = mkdtempSync(join(tmpdir(), "story-helper-metadata-"));
  const file = declaration.path;
  const calls: string[][] = [];
  const checks: Parameters<PhaseTools["runCheck"]>[0][] = [];
  const reports: object[] = [];
  const put = (name: string, value: string): void => {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
  };
  const git: PhaseTools["git"] = (args, input) => {
    calls.push([...args]);
    return execFileSync("git", [
      "-c", "user.name=Replay fixture", "-c", "user.email=replay-fixture@example.com",
      "-c", "commit.gpgsign=false", ...args,
    ], { cwd: root, encoding: "utf8", input, stdio: "pipe" });
  };
  const commit = (subject: string): string => {
    git(["add", "--all"]);
    git(["commit", "--quiet", "-s", "-m", subject]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  try {
    git(["init", "--quiet", "--object-format=sha1"]);
    put(file, original.replace('"original"', '"baseline"'));
    put(`${phaseDir}/${scopeFile}`, `${file}\n`);
    const base = commit("record phase baseline");
    put(file, original);
    const producer = commit("record historical assertion");
    put(file, final);
    put(`${phaseDir}/base.sha`, `${base}\n`);
    if (committedLedger !== "absent") {
      put(`${phaseDir}/${ledger}`, `phase ${committedLedger === "abbreviated" ? producer.slice(0, 7) : producer}\n`);
    }
    const entry = {
      label: committedEntry === "missing-label" ? fix.label : declaration.label,
      path: file, helpers: ["$baselineΔ"],
      producerBlob: git(["hash-object", "--stdin"], original).trim(),
      finalBlob: git(["hash-object", "--stdin"], final).trim(),
      effectiveBlob: git(["hash-object", "--stdin"], effective).trim(),
    };
    if (committedEntry !== "absent") {
      put(`${phaseDir}/${descriptor}`, committedEntry === "bad-json" ? "{" : JSON.stringify({ version: 1, entries: [entry] }));
    }
    const exemptionFile = join(root, phaseDir, "tdd-exempt.md");
    if (exemption === true) put(`${phaseDir}/tdd-exempt.md`, "recorded ordinary exemption\n");
    const head = commit("record final tests and replay declaration");
    if (workingFile !== undefined && workingState !== "removed") put(`${phaseDir}/${workingFile}`, "working-only change\n");
    if (workingFile !== undefined && workingState === "removed") rmSync(join(root, phaseDir, workingFile));
    calls.length = 0;

    const selected = [{ project: "gates", file }];
    await checkPhase({
      mode: "check", feature, phase: "1", setup: "pnpm run setup:offline", patterns: [":(glob)**/*.test.ts"],
    }, {
      root, git, exists: existsSync,
      read: (path) => {
        if (workingState === "unreadable" && path === join(root, phaseDir, workingFile ?? "")) throw new Error(diagnostic);
        return readFileSync(path, "utf8");
      },
      ...(adapter === "native" ? {
        hasCommittedHelperFile: (revision: string, path: string) => git(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]) !== "",
      } : {}),
      write: writeFileSync,
      mkdir: (path) => { mkdirSync(path, { recursive: true }); },
      runCheck: (check) => {
        checks.push(check);
        return Promise.resolve({
          evidence: check.mode === "head" ? { status: "green", assertions: [] } : {
            status: "red", assertions: [{
              file, project: "gates", test: "preserves the historical baseline", diagnostic: "expected the historical baseline",
              source: { line: 6, text: assertion, occurrence: 1 },
            }],
          },
          input: "controlled worker evidence", seconds: 0, resumed: false, selected,
        });
      },
      emit: (report) => { reports.push(report); },
    });
    expect(reports).toHaveLength(1);
    const ordinaryExemption = exemption === true && committedEntry === "absent" && committedLedger === "absent";
    const ordinaryHead = checks.at(-1);
    expect(ordinaryHead?.mode).toBe(ordinaryExemption ? undefined : "head");
    expect(ordinaryHead?.revision).toBe(ordinaryExemption ? undefined : head);
    expect(ordinaryHead?.selection.extra).toEqual(ordinaryExemption ? undefined : [file]);
    expect(ordinaryHead?.testHelperOverlays).toBeUndefined();
    return { calls, checks, entry, exemptionFile, head, producer, report: reports[0] };
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

describe("committed descriptor admission during phase checks", () => {
  it.each(["native", "legacy"] as const)("reads committed phase inputs through the %s adapter", async (adapter) => {
    const { calls, checks, entry, head, producer, report } = await checkDescriptor({ adapter });
    expect(checks.map(({ mode }) => mode)).toEqual(["red", "base", "head"]);
    expect(checks[1]?.testHelperOverlays).toEqual([{ ...entry, producer, contents: effective }]);
    const descriptorPath = `${phaseDir}/${descriptor}`;
    const descriptorReads = calls.filter((args) => (
      args[0] === "show" && args[1] === `${head}:${descriptorPath}`
      || args[0] === "ls-tree" && args[3] === head && args.at(-1) === `:(literal)${descriptorPath}`
    ));
    const expectedRead = ["ls-tree", "--full-tree", "-z", head, "--", `:(literal)${descriptorPath}`];
    expect(descriptorReads).toEqual(adapter === "native" ? [expectedRead, expectedRead] : [["show", `${head}:${descriptorPath}`]]);
    expect(report).toMatchObject({ status: "pass", problems: [] });
  });

  it("uses the committed native descriptor when its working file is absent", async () => {
    const { checks, report } = await checkDescriptor({ workingFile: descriptor, workingState: "removed" });
    expect(checks.map(({ mode }) => mode)).toEqual(["red", "base", "head"]);
    expect(checks[1]?.testHelperOverlays).toHaveLength(1);
    expect(report).toMatchObject({ status: "pass", problems: [] });
  });

  it("leaves an ordinary phase on its ordinary route when both descriptor copies are absent", async () => {
    const { checks, report } = await checkDescriptor({ committedEntry: "absent" });
    expect(checks.map(({ mode }) => mode)).toEqual(["red", "base", "head"]);
    expect(checks[0]?.exactProducerRevision).toBeUndefined();
    expect(checks[1]?.testHelperOverlays).toBeUndefined();
    expect(report).toMatchObject({ status: "pass", problems: [] });
  });

  it("uses the recorded exemption for an ordinary phase without signed red evidence", async () => {
    const { checks, report, exemptionFile, head } = await checkDescriptor({
      committedEntry: "absent", committedLedger: "absent", exemption: true,
    });
    expect(checks).toEqual([]);
    expect(report).toEqual({ phase: "1", status: "exempt", reason_file: exemptionFile, head });
  });

  it("continues ordinary replay when a signed red exists alongside a stale exemption", async () => {
    const { checks, report, producer } = await checkDescriptor({ committedEntry: "absent", exemption: true });
    expect(checks.map(({ mode }) => mode)).toEqual(["red", "base", "head"]);
    expect(report).toMatchObject({ status: "pass", red_commits: [{ sha: producer, exit_code: 1 }], head_exit: 0 });
  });

  it("fails an ordinary phase with neither signed red evidence nor an exemption and still checks the head", async () => {
    const { checks, report } = await checkDescriptor({ committedEntry: "absent", committedLedger: "absent" });
    expect(checks.map(({ mode }) => mode)).toEqual(["base", "head"]);
    expect(report).toMatchObject({
      status: "fail", red_commits: [], head_exit: 0,
      problems: ["no red commit recorded (red.sh) and no tdd-exempt.md"],
    });
  });

  it("refuses a committed helper declaration with no producer despite an ordinary exemption", async () => {
    const { checks, report } = await checkDescriptor({ committedLedger: "absent", exemption: true });
    expect(checks.map(({ mode }) => mode)).toEqual(["head"]);
    const problem = `${descriptor}: entry has no committed producer label`;
    expect(report).toMatchObject({
      status: "fail", red_commits: [], final_tests_on_base_exit: 2, head_exit: 0,
      problems: ["no red commit recorded (red.sh) and no tdd-exempt.md", `final tests on base: ${problem}`],
      focused: {
        base: { evidence: { status: "invalid", assertions: [], problem }, selected: [] },
        head: { evidence: { status: "green" } },
      },
    });
  });

  it.each([
    { name: "uncommitted descriptor", options: { committedEntry: "absent", workingFile: descriptor, workingState: "edited" },
      reasons: `working ${descriptor} differs from the committed candidate. the candidate must commit the descriptor` },
    { name: "unreadable uncommitted descriptor", options: { committedEntry: "absent", workingFile: descriptor, workingState: "unreadable" },
      reasons: `working descriptor: ${diagnostic}. the candidate must commit the descriptor` },
    { name: "edited descriptor", options: { workingFile: descriptor, workingState: "edited" },
      reasons: `working ${descriptor} differs from the committed candidate` },
    { name: "edited scope", options: { workingFile: scopeFile, workingState: "edited" },
      reasons: `working ${scopeFile} differs from the committed candidate` },
    { name: "unreadable ledger", options: { workingFile: ledger, workingState: "unreadable" },
      reasons: `${ledger}: ${diagnostic}` },
    { name: "malformed descriptor", options: { committedEntry: "bad-json" }, reasons: "expected valid test helper JSON" },
    { name: "unknown producer label", options: { committedEntry: "missing-label" }, reasons: "entry has no committed producer label" },
    { name: "missing committed ledger in the legacy adapter", options: { adapter: "legacy", committedLedger: "absent" },
      reasons: "entry has no committed producer label" },
    { name: "abbreviated producer commit", options: { committedLedger: "abbreviated" },
      reasons: "the committed red ledger must contain full producer commit IDs" },
  ] as const)("refuses $name and still runs the independent head", async ({ options, reasons }) => {
    const { checks, report } = await checkDescriptor(options);
    expect(checks.some(({ mode }) => mode === "base")).toBe(false);
    const problem = `${descriptor}: ${reasons}`;
    expect(report).toMatchObject({
      status: "fail", final_tests_on_base_exit: 2, head_exit: 0,
      problems: [
        ...(checks.some(({ mode }) => mode === "red") ? [] : ["no red commit recorded (red.sh) and no tdd-exempt.md"]),
        `final tests on base: ${problem}`,
      ],
      focused: {
        base: { evidence: { status: "invalid", assertions: [], problem }, resumed: false, selected: [] },
        head: { evidence: { status: "green" } },
      },
    });
  });
});
