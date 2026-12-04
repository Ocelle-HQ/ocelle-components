import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { runCheck } from "../bin/story-evidence.ts";
import type { CheckTools } from "../bin/story-evidence.ts";
import type { ToolRun } from "../lib/spawn.ts";
import { checkKey } from "../lib/story-cache.ts";
import type { StoryCacheRuntime } from "../lib/story-cache.ts";
import { composeTestHelperOverlay } from "../lib/story-test-overlay.ts";
import type { TestHelperOverlayIdentity } from "../lib/story-test-overlay.ts";
import type { StoryEvidence } from "../lib/test-evidence.ts";

const root = "/workspace/story-replay";
const temp = "/tmp/ocelle-story-sample";
const tested = `${temp}/checkout`;
const cacheDir = `${root}/reports/story-evidence`;
const key = "tested-input";
const cache = `${cacheDir}/${key}.json`;
const log = `${root}/specs/001-answer/reviews/phase-1/check-head.log`;
const revision = "a".repeat(40);
const changed = "test/answer.test.ts";
const deleted = "test/obsolete.test.ts";
const selection = {
  changed: [changed], deleted: [deleted], extra: ["test/form.test.ts"],
  changedLines: { [changed]: [{ start: 4, end: 4 }] },
};
const setup = "pnpm run setup:offline";
const answerFile = { project: "gates", file: changed };
const selected = [answerFile];
const red: StoryEvidence = { status: "red", assertions: [{
  ...answerFile, test: "keeps the answer", source: { line: 4, occurrence: 1, text: "expect(answer).toBe(value);" },
  diagnostic: "expected old value to be the answer",
}] };

type Check = Parameters<typeof runCheck>[0];
const check: Check = { mode: "head", revision, expected: [], missingModules: [], selection, log };

function outcome(exitCode: number | null = 0, stdout = "", stderr = ""): ToolRun {
  return { exitCode, stdout, stderr };
}

function fixture({ workerReport }: { readonly workerReport: { readonly evidence: StoryEvidence; readonly selected: typeof selected } }) {
  const records = new Map<string, unknown>();
  const events: { operation: string; args: unknown[] }[] = [];
  const record = (operation: string, ...args: unknown[]) => { events.push({ operation, args }); };
  let linked = false;
  let time = 1_000;
  const tools: CheckTools = {
    root, pid: 42,
    now: () => { const previous = time; time += 750; return previous; },
    key: (item, command) => { record("key", item, command); return { key, reusable: true }; },
    git: (args, cwd) => {
      record("git", args, cwd);
      if (args[0] === "worktree" && args[1] === "add") linked = true;
      else if (args[0] === "worktree" && args[1] === "remove") linked = false;
      return "";
    },
    tempDir: () => { record("tempDir"); return temp; },
    exists: (filename) => filename === tested ? linked : records.has(filename),
    readJson: (filename) => {
      record("readJson", filename);
      if (!records.has(filename)) throw new Error("no saved evidence");
      return records.get(filename);
    },
    writeJson: (filename, value) => { record("writeJson", filename, value); records.set(filename, value); },
    writeLog: (filename, text) => { record("writeLog", filename, text); },
    mkdir: (directory) => { record("mkdir", directory); },
    remove: (target, recursive) => { record("remove", target, recursive); records.delete(target); },
    rename: (temporary, final) => {
      record("rename", temporary, final);
      records.set(final, records.get(temporary));
      records.delete(temporary);
    },
    setup: (command, cwd) => {
      record("setup", command, cwd);
      return Promise.resolve(outcome());
    },
    worker: (cwd, input, output) => {
      record("worker", cwd, input, output);
      records.set(output, workerReport);
      return Promise.resolve(outcome());
    },
  };
  return { tools, records, events };
}

const bundled = "/browser-cache/chromium-1248/chrome-linux64/chrome";
const headless = "/browser-cache/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = { path: bundled, size: 500, modified: 10, version: "Chromium 156" };
const shell = { path: headless, size: 440, modified: 30, version: "Chromium Headless 156" };

const cacheSelection = { changed: ["test/answer.test.ts", "test/helper.ts"], deleted: [], extra: [], changedLines: {} };
const phase = {
  mode: "base" as const,
  revision: "phase-base",
  overlay: "phase-test-overlay",
  expected: [],
  missingModules: [],
  selection: cacheSelection,
};
const runtime: StoryCacheRuntime = {
  browser: { browser, headless: shell },
  environment: {},
  node: "v26.13.0",
  platform: "linux",
  architecture: "x64",
  pnpm: "12.16.1",
  tree: () => "tree-111",
  blob: (_revision, path) => `test content for ${path}`,
  runnerFile: (path) => `file content for ${path}`,
};
const initial = () => checkKey(phase, setup, runtime);

const verifiedHelper = {
  label: "phase",
  path: "test/answer.test.ts",
  helpers: ["settledOffset", "reportField"],
  producer: "1".repeat(40),
  producerBlob: "2".repeat(40),
  finalBlob: "3".repeat(40),
  effectiveBlob: "4".repeat(40),
  contents: 'function settledOffset() { return 0; }\nfunction reportField() { return "scroll"; }\n',
};

it("keeps the ordinary cache key stable when only the helper composer changes", () => {
  const withHelpers = { ...phase, testHelperOverlays: [verifiedHelper] };
  const composer = "gates/lib/story-test-overlay.ts";
  const changed: StoryCacheRuntime = { ...runtime,
    runnerFile: (path) => path === composer ? "updated test-helper composer bytes" : runtime.runnerFile(path),
  };
  expect(checkKey(phase, setup, changed)).toEqual(initial());

  const before = checkKey(withHelpers, setup, runtime);
  const after = checkKey(withHelpers, setup, changed);
  expect(after.key).not.toBe(before.key);
  expect([before.reusable, after.reusable]).toEqual([true, true]);
});

const helperAssertion = 'expect(settledOffset()).toBe("corrected");';
const producerSource = `const boundary = "historical";
function settledOffset(): string {
  const offset = "historical";
  return offset;
}
${helperAssertion}
`;
const candidateSource = `const boundary = "candidate";
function settledOffset(): string {
  return "corrected";
}
function label(): string {
  function readBoundary(): string {
    return boundary;
  }
  return readBoundary();
}
${helperAssertion}
`;
const composedSource = `const boundary = "candidate";
function settledOffset(): string {
  const offset = "historical";
  return offset;
}
function label(): string {
  function readBoundary(): string {
    return boundary;
  }
  return readBoundary();
}
${helperAssertion}
`;

function withCommittedHelpers(
  candidate: string,
  effective: string,
  check: (compose: () => ReturnType<typeof composeTestHelperOverlay>, identity: TestHelperOverlayIdentity) => void,
): void {
  const repository = mkdtempSync(join(tmpdir(), "story-helper-parser-"));
  const path = "offset.test.ts";
  const git = (args: readonly string[], input?: string) =>
    execFileSync("git", ["-c", "user.name=Replay fixture", "-c", "user.email=replay-fixture@example.com",
      "-c", "commit.gpgsign=false", ...args], { cwd: repository, encoding: "utf8", input });
  const commit = (contents: string, message: string) => {
    writeFileSync(join(repository, path), contents);
    git(["add", "--", path]);
    git(["commit", "--quiet", "-s", "-m", message]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  try {
    git(["init", "--quiet"]);
    const producer = commit(producerSource, "record the historical test");
    const head = commit(candidate, "record the current test");
    const declared = {
      label: "phase", path, helpers: ["settledOffset"],
      producerBlob: git(["rev-parse", `${producer}:${path}`]).trim(),
      finalBlob: git(["rev-parse", `${head}:${path}`]).trim(),
      effectiveBlob: git(["hash-object", "--stdin"], effective).trim(),
    };
    check(() => composeTestHelperOverlay(ts, declared, producer, head, git,
      [{ text: helperAssertion, occurrence: 1, line: 6 }], [{ start: 1, end: 11 }]), { ...declared, producer });
  } finally {
    rmSync(repository, { force: true, recursive: true });
  }
}

describe("historical test helper parsing", () => {
  it("restores the unique top-level body and preserves the unrelated nested function", () => {
    withCommittedHelpers(candidateSource, composedSource, (compose, identity) => {
      expect(compose()).toEqual({
        overlay: { ...identity, contents: composedSource },
        changedLines: [{ start: 1, end: 1 }, { start: 6, end: 12 }],
      });
    });
  });

  it("rejects a TypeScript parse diagnostic outside an otherwise valid helper", () => {
    const malformed = "const boundary = ;";
    const boundary = 'const boundary = "candidate";';
    withCommittedHelpers(candidateSource.replace(boundary, malformed), composedSource.replace(boundary, malformed), (compose) => {
      expect(compose).toThrow(new Error("test source could not be parsed as TypeScript"));
    });
  });

  it("rejects two declarations with the requested name even when one is nested", () => {
    const duplicate = (source: string) => source.replaceAll("readBoundary", "settledOffset");
    withCommittedHelpers(duplicate(candidateSource), duplicate(composedSource), (compose) => {
      expect(compose).toThrow(new Error("expected a unique top-level function body for settledOffset"));
    });
  });

  it("rejects a requested function declared only inside another function", () => {
    const nested = (body: string) => `function label(): string {
  function settledOffset(): string ${body}
  return settledOffset();
}
const settledOffset = label;
${helperAssertion}
`;
    const candidate = nested('{\n    return "corrected";\n  }');
    const effective = nested('{\n  const offset = "historical";\n  return offset;\n}');
    withCommittedHelpers(candidate, effective, (compose) => {
      expect(compose).toThrow(new Error("expected a unique top-level function body for settledOffset"));
    });
  });

  it("rejects a top-level declaration without a body", () => {
    const bodyless = `declare function settledOffset(): string;
${helperAssertion}
`;
    withCommittedHelpers(bodyless, composedSource, (compose) => {
      expect(compose).toThrow(new Error("expected a unique top-level function body for settledOffset"));
    });
  });
});

type WriterOverlay = import("../lib/story-test-overlay.ts").TestHelperOverlay;

const restoredText = 'function answer(): string { return "the complete final body"; }\n';
const effectiveText = 'function answer(): string { return "old"; }\n';
const alternateText = 'function answer(): string { return "other"; }\n';
const untouchedText = "separate fixture bytes\n";

interface WriterFixture {
  readonly root: string;
  readonly destination: string;
  readonly neighbor: string;
  readonly overlay: WriterOverlay;
  readonly materialize: typeof import("../lib/story-test-overlay.ts").materializeTestHelpers;
  readonly verify: typeof import("../lib/story-test-overlay.ts").verifyMaterializedTestHelpers;
  readonly expectClosed: () => void;
}

async function withWriterFixture(run: (fixture: WriterFixture) => void): Promise<void> {
  const { default: fs } = await import("node:fs");
  const { syncBuiltinESMExports } = await import("node:module");
  const { vi } = await import("vitest");
  const { materializeTestHelpers, verifyMaterializedTestHelpers } = await import("../lib/story-test-overlay.ts");
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), "story-helper-writer-")));
  const destination = join(root, changed);
  const neighbor = join(root, "test/neighbor.txt");
  try {
    mkdirSync(join(root, "test"));
    writeFileSync(destination, restoredText);
    writeFileSync(neighbor, untouchedText);
    const inode = statSync(destination);
    const blob = (contents: string) => execFileSync("git", ["hash-object", "--stdin"], { cwd: root, encoding: "utf8", input: contents }).trim();
    const effectiveBlob = blob(effectiveText);
    const overlay: WriterOverlay = {
      label: "phase", path: changed, helpers: ["answer"], producer: revision,
      producerBlob: effectiveBlob, finalBlob: blob(restoredText), effectiveBlob, contents: effectiveText,
    };

    const opened: number[] = [];
    const open = fs.openSync;
    const observer = vi.spyOn(fs, "openSync").mockImplementation((path, flags, mode) => {
      const handle = open(path, flags, mode);
      if (path === destination && flags === (fs.constants.O_RDWR | fs.constants.O_NOFOLLOW)) opened.push(handle);
      return handle;
    });
    syncBuiltinESMExports();
    const statIfOpen = (handle: number) => {
      try {
        return fs.fstatSync(handle);
      } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "EBADF") return undefined;
        throw error;
      }
    };
    const expectClosed = () => { expect(opened.map(statIfOpen)).toStrictEqual([undefined]); };
    try {
      run({
        root, destination, neighbor, overlay, materialize: materializeTestHelpers,
        verify: verifyMaterializedTestHelpers, expectClosed,
      });
    } finally {
      observer.mockRestore();
      syncBuiltinESMExports();
      for (const handle of opened) {
        const remaining = statIfOpen(handle);
        if (remaining?.dev === inode.dev && remaining.ino === inode.ino) fs.closeSync(handle);
      }
    }
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

describe("historical test helper writer", () => {
  it("refuses a non-test path even when its bytes match the verified test blob", async () => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize }) => {
      const path = "test/answer.ts";
      const nonTest = join(root, path);
      writeFileSync(nonTest, restoredText);
      expect(() => { materialize(root, [{ ...overlay, path }]); }).toThrow(new Error("invalid test helper destination"));
      expect(readFileSync(nonTest, "utf8")).toBe(restoredText);
      expect(readFileSync(destination, "utf8")).toBe(restoredText);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });

  it("writes only the nested destination when its basename also exists in an ancestor directory", async () => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize, verify }) => {
      const path = "test/nested/answer.test.ts";
      const nested = join(root, path);
      mkdirSync(join(root, "test/nested"));
      writeFileSync(nested, restoredText);
      const request = { ...overlay, path };
      materialize(root, [request]);
      verify(root, [request]);
      expect(readFileSync(nested, "utf8")).toBe(effectiveText);
      expect(readFileSync(destination, "utf8")).toBe(restoredText);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });

  it("refuses a regular file in place of a nested parent directory", async () => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize }) => {
      const parent = join(root, "test/blocked");
      writeFileSync(parent, untouchedText);
      expect(() => { materialize(root, [{ ...overlay, path: "test/blocked/answer.test.ts" }]); })
        .toThrow(new Error("test helper destination has a non-directory parent"));
      expect(readFileSync(parent, "utf8")).toBe(untouchedText);
      expect(readFileSync(destination, "utf8")).toBe(restoredText);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });

  it("writes the exact shorter verified helper, discards the old tail and closes the file", async () => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize, verify, expectClosed }) => {
      expect(statSync(destination).size).toBeGreaterThan(Buffer.byteLength(effectiveText));
      materialize(root, [overlay]);
      expectClosed();
      expect(readFileSync(destination)).toEqual(Buffer.from(effectiveText));
      expect(statSync(destination).size).toBe(Buffer.byteLength(effectiveText));
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
      expect(() => { verify(root, [overlay]); }).not.toThrow();
    });
  });

  it.each(["restored", "effective"] as const)("refuses mismatched %s bytes before any write and closes the file", async (mismatch) => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize, expectClosed }) => {
      const before = mismatch === "restored" ? alternateText : restoredText;
      writeFileSync(destination, before);
      const supplied = mismatch === "effective" ? { ...overlay, contents: alternateText } : overlay;
      expect(() => { materialize(root, [supplied]); }).toThrow("restored test helper file has unexpected bytes");
      expectClosed();
      expect(readFileSync(destination, "utf8")).toBe(before);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });

  it("rejects a directory at the owned destination and keeps its marker and the restored file intact", async () => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize }) => {
      const directory = "test/directory.test.ts";
      const marker = join(root, directory, "marker.txt");
      mkdirSync(join(root, directory));
      writeFileSync(marker, untouchedText);
      expect(() => { materialize(root, [{ ...overlay, path: directory }]); })
        .toThrow(new Error("test helper destination is not a regular file"));
      expect(readFileSync(marker, "utf8")).toBe(untouchedText);
      expect(readFileSync(destination, "utf8")).toBe(restoredText);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });

  it("rejects changed effective bytes during post-write verification without rewriting either file", async () => {
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize, verify, expectClosed }) => {
      materialize(root, [overlay]);
      expectClosed();
      expect(() => { verify(root, [overlay]); }).not.toThrow();
      writeFileSync(destination, alternateText);
      expect(() => { verify(root, [overlay]); }).toThrow("effective test helper file changed during replay");
      expect(readFileSync(destination, "utf8")).toBe(alternateText);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });

  it("rejects an incomplete write before truncation and still closes the file", async () => {
    const { default: fs } = await import("node:fs");
    const { syncBuiltinESMExports } = await import("node:module");
    const { vi } = await import("vitest");
    await withWriterFixture(({ root, destination, neighbor, overlay, materialize, expectClosed }) => {
      const write = vi.spyOn(fs, "writeSync").mockImplementationOnce(() => 0);
      syncBuiltinESMExports();
      try {
        expect(() => { materialize(root, [overlay]); }).toThrow("incomplete test helper write");
        expect(write).toHaveBeenCalledExactlyOnceWith(expect.any(Number), Buffer.from(effectiveText), 0, Buffer.byteLength(effectiveText), 0);
      } finally {
        write.mockRestore();
        syncBuiltinESMExports();
      }
      expectClosed();
      expect(readFileSync(destination, "utf8")).toBe(restoredText);
      expect(readFileSync(neighbor, "utf8")).toBe(untouchedText);
    });
  });
});

it("reuses legacy base evidence but requires a fresh worker for a historical helper", async () => {
  const scratch = mkdtempSync(join(tmpdir(), "story-helper-cache-"));
  const checkout = join(scratch, "checkout");
  const destination = join(checkout, changed);
  try {
    mkdirSync(join(checkout, "test"), { recursive: true });
    writeFileSync(destination, restoredText);
    const blob = (text: string) => execFileSync("git", ["hash-object", "--stdin"], { cwd: scratch, encoding: "utf8", input: text }).trim();
    const effectiveBlob = blob(effectiveText);
    const identity = {
      label: "phase", path: changed, helpers: ["answer"], producer: "c".repeat(40),
      producerBlob: effectiveBlob, finalBlob: blob(restoredText), effectiveBlob,
    };
    const overlay = "b".repeat(40);
    const base: Check = { ...check, mode: "base", overlay, expected: red.assertions, missingModules: ["src/answer.ts"] };
    const cachedMissing: StoryEvidence = { status: "missing-module", assertions: red.assertions };
    const header = { mode: base.mode, revision, overlay, input: key, selected, evidence: cachedMissing, seconds: 3 };
    const saved = { key, evidence: cachedMissing, selected, log: `${JSON.stringify(header)}\ncached log\n` };
    const options = { workerReport: { evidence: red, selected } };
    const legacy = fixture(options);
    legacy.records.set(cache, saved);

    expect(await runCheck(base, setup, legacy.tools)).toEqual({
      evidence: cachedMissing, input: key, seconds: 0.75, resumed: true, selected,
    });
    expect(legacy.events.map(({ operation }) => operation)).toEqual(["key", "readJson", "writeLog"]);

    const historical = fixture(options);
    const request: Check = { ...base, missingModules: [], testHelperOverlays: [{ ...identity, contents: effectiveText }] };
    // Match the later header and assertion checks so the cache outcome alone controls admission.
    const historicalHeader = { ...header, testHelperOverlays: [identity] };
    historical.records.set(cache, { ...saved, log: `${JSON.stringify(historicalHeader)}\ncached log\n` });

    expect(await runCheck(request, setup, { ...historical.tools, tempDir: () => scratch })).toEqual({
      evidence: red, input: key, seconds: 0.75, resumed: false, selected, testHelperOverlays: [identity],
    });
    expect(historical.events).toContainEqual({
      operation: "worker", args: [checkout, join(scratch, "selection.json"), join(scratch, "result.json")],
    });
    expect(readFileSync(destination, "utf8")).toBe(effectiveText);
    expect(historical.records.get(cache)).toMatchObject({ key, evidence: red, selected });
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});
