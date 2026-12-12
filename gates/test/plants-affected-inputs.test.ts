import { execFileSync } from "node:child_process";
import { chmodSync, closeSync, lstatSync, mkdirSync, mkdtempSync, openSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import type { PathLike } from "node:fs";
import { open, readlink } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { changedInputs, comparableFile } from "../bin/plants.ts";
import { runTool } from "../lib/spawn.ts";
import type { ToolRun } from "../lib/spawn.ts";

vi.mock("node:fs/promises", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  return { ...real, open: vi.fn(real.open), readlink: vi.fn(real.readlink) };
});

vi.mock("../lib/spawn.ts", async (importOriginal) => {
  const real = await importOriginal<typeof import("../lib/spawn.ts")>();
  return { ...real, runTool: vi.fn(real.runTool) };
});

const nativeFs = await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises");
const nativeSpawn = await vi.importActual<typeof import("../lib/spawn.ts")>("../lib/spawn.ts");
const roots: string[] = [];
const handles: FileHandle[] = [];
const manifest = "packages/elements/package.json";
const baseText = '{"name":"@ocelle/elements","type":"module","version":"1.0.0"}\n';
const workText = '{"name":"@ocelle/elements","type":"module","version":"1.0.0","description":"Working tree"}\n';
const revision = "a".repeat(40);

afterEach(async () => {
  vi.mocked(open).mockReset();
  vi.mocked(readlink).mockReset();
  vi.mocked(runTool).mockReset();
  await Promise.allSettled(handles.splice(0).map((handle) => handle.close()));
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture(env: NodeJS.ProcessEnv = process.env) {
  const at = realpathSync(mkdtempSync(join(tmpdir(), "ocelle-affected-inputs-")));
  roots.push(at);
  const file = (path: string, content: string | Uint8Array): void => {
    const absolute = join(at, path);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  };
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: at, encoding: "utf8", env });
  const commit = (...initArgs: readonly string[]): string => {
    git("init", "-q", ...initArgs);
    git("add", "-A");
    git("commit", "-qm", "affected inputs fixture");
    git("tag", "phase-base");
    return git("rev-parse", "HEAD").trim();
  };
  return { at, file, git, commit, checkout: { at, info: lstatSync(at, { bigint: true }) } };
}

/** Observe the test host's ordinary descriptor support on a known regular fixture. */
function canReadDescriptor(at: string): boolean {
  if (process.platform !== "linux") return false;
  const fd = openSync(at, "r");
  try {
    return readlinkSync(`/proc/self/fd/${String(fd)}`) === realpathSync(at);
  } catch {
    return false;
  } finally {
    closeSync(fd);
  }
}

function recordRealHandles(observe?: (path: PathLike, handle: FileHandle) => Promise<void>): void {
  vi.mocked(open).mockImplementation(async (path, flags, mode) => {
    const handle = await nativeFs.open(path, flags, mode);
    handles.push(handle);
    if (observe !== undefined) await observe(path, handle);
    return handle;
  });
}

const result = (stdout: string, exitCode = 0): ToolRun => ({ stdout, exitCode, stderr: "" });
const treeRecord = (mode: string, oid: string, path = manifest) => `${mode} blob ${oid}\t${path}\0`;
const indexRecord = (mode: string, oid: string, path = manifest) => `${mode} ${oid} 0\t${path}\0`;

function gitRecords(tree: ToolRun, index: ToolRun, blob: ToolRun = result(baseText)) {
  const calls: string[][] = [];
  const git = (args: readonly string[]): Promise<ToolRun> => {
    calls.push([...args]);
    if (args.includes("ls-tree")) return Promise.resolve(tree);
    if (args.includes("ls-files")) return Promise.resolve(index);
    return Promise.resolve(blob);
  };
  return { git, calls };
}

const readTree = ["--literal-pathspecs", "ls-tree", "-z", revision, "--", manifest];
const readIndex = ["--literal-pathspecs", "ls-files", "--stage", "-z", "--", manifest];

describe("op 059 affected descriptor inputs", () => {
  it.each([
    { label: "40-digit regular blob", mode: "100644", flags: 0o644, oid: "b".repeat(40) },
    { label: "64-digit executable blob", mode: "100755", flags: 0o755, oid: "c1".repeat(32) },
  ])("compares held working bytes with the exact base $label", async ({ mode, flags, oid }) => {
    const { at, file, checkout } = fixture();
    file(manifest, workText);
    const leaf = join(at, manifest);
    chmodSync(leaf, flags);
    const supported = canReadDescriptor(leaf);
    recordRealHandles();
    const recorded = gitRecords(result(treeRecord(mode, oid)), result(indexRecord(mode, oid)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toEqual(supported ? { base: baseText, current: workText } : undefined);
    expect(recorded.calls).toEqual(process.platform !== "linux" ? [] : supported ? [readTree, readIndex, ["cat-file", "blob", oid]] : [readTree, readIndex]);
    expect(handles.map(({ fd }) => fd)).toEqual(supported ? [-1, -1, -1, -1] : handles.map(() => -1));
  });

  it.each([
    { name: "failed tree command", tree: result(treeRecord("100644", revision), 2) },
    { name: "failed index command", index: result(indexRecord("100644", revision), 2) },
    { name: "unsupported tree mode", tree: result(treeRecord("120000", revision)) },
    { name: "unsupported index mode", index: result(indexRecord("120000", revision)) },
    { name: "mismatched regular modes", index: result(indexRecord("100755", revision)) },
    { name: "incomplete tree object identity", tree: result(treeRecord("100644", revision.slice(1))) },
    { name: "unsupported tree object identity width", tree: result(treeRecord("100644", revision + "b")) },
    { name: "nonhex tree object identity", tree: result(treeRecord("100644", "g".repeat(40))) },
    { name: "nonhex 64-character tree object identity", tree: result(treeRecord("100644", "g".repeat(64))) },
    { name: "incomplete index object identity", index: result(indexRecord("100644", "")) },
    { name: "nonhex staged object identity", index: result(indexRecord("100644", "z".repeat(40))) },
    { name: "unmerged stage", index: result(indexRecord("100644", revision).replace(" 0\t", " 1\t")) },
    { name: "other tree filename", tree: result(treeRecord("100644", revision, "packages/tokens/package.json")) },
    { name: "other index filename", index: result(indexRecord("100644", revision, "packages/tokens/package.json")) },
    { name: "extra tree record", tree: result(treeRecord("100644", revision) + treeRecord("100644", revision)) },
    { name: "extra index record", index: result(indexRecord("100644", revision) + indexRecord("100644", revision)) },
    { name: "missing tree terminator", tree: result(treeRecord("100644", revision).slice(0, -1)) },
    { name: "missing index terminator", index: result(indexRecord("100644", revision).slice(0, -1)) },
  ])("refuses $name before opening or reading the fixture", async ({ tree, index }) => {
    const { file, checkout } = fixture();
    file(manifest, workText);
    recordRealHandles();
    const recorded = gitRecords(tree ?? result(treeRecord("100644", revision)), index ?? result(indexRecord("100644", revision)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    expect(recorded.calls).toEqual(process.platform === "linux" ? [readTree, readIndex] : []);
    expect(handles).toEqual([]);
  });

  it("uses metadata only for the exact regular root config", async () => {
    const { at, file, checkout } = fixture();
    const path = "vitest.config.ts";
    file(path, Buffer.from([0xff]));
    chmodSync(join(at, path), 0o644);
    const supported = canReadDescriptor(join(at, path));
    recordRealHandles();
    const recorded = gitRecords(result(treeRecord("100644", revision, path)), result(indexRecord("100644", revision, path)));
    expect(await comparableFile(checkout, recorded.git, revision, path, false)).toBe(supported ? true : undefined);
    expect(recorded.calls).toEqual(process.platform === "linux" ? [
      ["--literal-pathspecs", "ls-tree", "-z", revision, "--", path], ["--literal-pathspecs", "ls-files", "--stage", "-z", "--", path],
    ] : []);
    expect(handles.map(({ fd }) => fd)).toEqual(supported ? [-1, -1] : handles.map(() => -1));
  });

  it.each([result(baseText, 1), result("old\ufffdtext")])("refuses an unavailable base Blob and closes the held descriptors", async (blob) => {
    const { at, file, checkout } = fixture();
    file(manifest, workText);
    const supported = canReadDescriptor(join(at, manifest));
    recordRealHandles();
    const recorded = gitRecords(result(treeRecord("100644", revision)), result(indexRecord("100644", revision)), blob);
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    expect(recorded.calls).toEqual(process.platform !== "linux" ? [] : supported ? [readTree, readIndex, ["cat-file", "blob", revision]] : [readTree, readIndex]);
    expect(handles.map(({ fd }) => fd)).toEqual(supported ? [-1, -1, -1, -1] : handles.map(() => -1));
  });

  it("rejects malformed current UTF-8 and keeps a leading BOM in observed literal bytes", async () => {
    const { at, file, checkout } = fixture();
    file(manifest, Buffer.from([0xff]));
    const supported = canReadDescriptor(join(at, manifest));
    recordRealHandles();
    const recorded = gitRecords(result(treeRecord("100644", revision)), result(indexRecord("100644", revision)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    file(manifest, `\ufeff${workText}`);
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toEqual(supported ? { base: baseText, current: `\ufeff${workText}` } : undefined);
    expect(handles.map(({ fd }) => fd)).toEqual(supported ? Array<number>(8).fill(-1) : handles.map(() => -1));
  });

  it("closes real handles even when an inert descriptor observation does not prove a location", async () => {
    const { at, file, checkout } = fixture();
    file(manifest, workText);
    const supported = canReadDescriptor(join(at, manifest));
    recordRealHandles();
    vi.mocked(readlink).mockResolvedValueOnce(join(at, "unverified-fixture-location"));
    const recorded = gitRecords(result(treeRecord("100644", revision)), result(indexRecord("100644", revision)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    expect(recorded.calls).toEqual(process.platform === "linux" ? [readTree, readIndex] : []);
    expect(handles.map(({ fd }) => fd)).toEqual(supported ? [-1, -1, -1, -1] : handles.map(() => -1));
  });

  it("skips comparable Git reads without a Linux checkout", async () => {
    const { checkout } = fixture();
    const recorded = gitRecords(result("", 2), result("", 2));
    expect(await comparableFile(undefined, recorded.git, revision, manifest, true)).toBeUndefined();

    const platform = process.platform;
    const comparison = (() => {
      Object.defineProperty(process, "platform", { value: "darwin" });
      try {
        return comparableFile(checkout, recorded.git, revision, manifest, true);
      } finally {
        Object.defineProperty(process, "platform", { value: platform });
      }
    })();
    expect(await comparison).toBeUndefined();
    expect(recorded.calls).toEqual([]);
  });

  it.each(["dev", "ino"] as const)("stops after opening a checkout whose %s differs", async (field) => {
    const { at, file, checkout } = fixture();
    file(manifest, workText);
    checkout.info[field] += 1n;
    recordRealHandles();
    const recorded = gitRecords(result(treeRecord("100644", revision)), result(indexRecord("100644", revision)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    const opened = vi.mocked(open).mock.calls.map(([path]) => path);
    expect(opened).toEqual(process.platform === "linux" ? [at] : []);
    expect(handles.map(({ fd }) => fd)).toEqual(process.platform === "linux" ? [-1] : []);
  });

  it("rejects a working directory at the expected manifest path before opening it", async () => {
    const { at, checkout } = fixture();
    mkdirSync(join(at, manifest), { recursive: true });
    recordRealHandles();
    const recorded = gitRecords(result(treeRecord("100644", revision)), result(indexRecord("100644", revision)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    expect(vi.mocked(open).mock.calls.some(([path]) => typeof path === "string" && path.endsWith("/package.json"))).toBe(false);
    expect(recorded.calls).toEqual(process.platform === "linux" ? [readTree, readIndex] : []);
  });

  it.each(["a nonregular file", "a different inode"] as const)("refuses held manifest metadata reporting %s", async (observed) => {
    const { at, file, checkout } = fixture();
    file(manifest, workText);
    const supported = canReadDescriptor(join(at, manifest));
    let observedLeaf = false;
    recordRealHandles(async (path, handle) => {
      if (typeof path !== "string" || !path.endsWith("/package.json")) return;
      const info = await handle.stat({ bigint: true });
      if (observed === "a nonregular file") info.isFile = () => false;
      else info.ino += 1n;
      vi.spyOn(handle, "stat").mockResolvedValue(info);
      observedLeaf = true;
    });
    const recorded = gitRecords(result(treeRecord("100644", revision)), result(indexRecord("100644", revision)));
    expect(await comparableFile(checkout, recorded.git, revision, manifest, true)).toBeUndefined();
    expect(observedLeaf).toBe(supported);
    expect(recorded.calls).toEqual(process.platform === "linux" ? [readTree, readIndex] : []);
    expect(handles.map(({ fd }) => fd)).toEqual(supported ? [-1, -1, -1, -1] : handles.map(() => -1));
  });

  it("withholds blob reads when the supplied checkout identity or the regular leaf mode does not match", async () => {
    const { at, file, checkout } = fixture();
    file(manifest, workText);
    const absolute = join(at, manifest);
    const supported = canReadDescriptor(absolute);
    const otherDirectory = join(at, "second-checkout-directory");
    mkdirSync(otherDirectory);
    const otherIdentity = lstatSync(otherDirectory, { bigint: true });
    recordRealHandles();
    const tree = result(treeRecord("100644", revision));
    const index = result(indexRecord("100644", revision));
    const rootMismatch = gitRecords(tree, index);
    expect(await comparableFile({ at, info: otherIdentity }, rootMismatch.git, revision, manifest, true)).toBeUndefined();
    expect(rootMismatch.calls).toEqual(process.platform === "linux" ? [readTree, readIndex] : []);
    expect(handles.map(({ fd }) => fd)).toEqual(process.platform === "linux" ? [-1] : []);

    const afterRoot = handles.length;
    chmodSync(absolute, 0o755);
    const modeMismatch = gitRecords(tree, index);
    expect(await comparableFile(checkout, modeMismatch.git, revision, manifest, true)).toBeUndefined();
    expect(modeMismatch.calls).toEqual(process.platform === "linux" ? [readTree, readIndex] : []);
    const leafHandles = handles.slice(afterRoot);
    expect(leafHandles.map(({ fd }) => fd)).toEqual(supported ? [-1, -1, -1, -1] : leafHandles.map(() => -1));
  });
});

describe("op 059 changed Git inputs", () => {
  it("combines the real Git path streams in UTF-16 order and compares the effective tree", async () => {
    const { at, file, git, commit } = fixture();
    const staged = '{"name":"@ocelle/elements","type":"module","version":"1.0.0","description":"Staged tree"}\n';
    const bmpPath = "\uE000-tracked.txt";
    const supplementaryPath = "\u{10000}-untracked.txt";
    file(manifest, baseText);
    file("vitest.config.ts", "export default {};\n");
    file(".gitignore", "*.ignored\n");
    file(bmpPath, "Old tracked content\n");
    file("original.txt", "A tracked name\n");
    const base = commit();
    file(manifest, staged);
    git("add", "--", manifest);
    file(manifest, workText);
    file("vitest.config.ts", "export default {};\n// Modified root config\n");
    git("mv", "--", "original.txt", "renamed.txt");
    file(bmpPath, "New tracked content\n");
    file(supplementaryPath, "New untracked content\n");
    file("Z-untracked.txt", "A distinct first path\n");
    file("ignored.ignored", "Excluded by Git\n");
    file("packages/new/package.json", '{"name":"unregistered"}\n');
    const hasManifest = canReadDescriptor(join(at, manifest));
    const hasConfig = canReadDescriptor(join(at, "vitest.config.ts"));
    const present = join(at, "existing-subdirectory");
    mkdirSync(present);
    expect(await changedInputs(`${present}/..`, "phase-base", process.env)).toEqual({
      paths: ["Z-untracked.txt", "original.txt", manifest, "packages/new/package.json", "renamed.txt", "vitest.config.ts", supplementaryPath, bmpPath],
      manifestChanges: new Map(hasManifest ? [[manifest, { base: baseText, current: workText }]] : []), rootVitestModified: hasConfig,
    });
    const commands = vi.mocked(runTool).mock.calls.map(([command, args, cwd]) => ({ command, args, cwd }));
    expect(commands.slice(0, 3)).toEqual([
      { command: "git", args: ["rev-parse", "--verify", "--quiet", "--end-of-options", "phase-base^{commit}"], cwd: at },
      { command: "git", args: ["diff", "--name-only", "--no-renames", "--no-ext-diff", "--relative", "-z", base, "--"], cwd: at },
      { command: "git", args: ["ls-files", "--others", "--exclude-standard", "-z"], cwd: at },
    ]);
    expect(commands.some(({ args }) => args.includes("packages/new/package.json"))).toBe(false);
    rmSync(join(at, "vitest.config.ts"));
    expect(await changedInputs(at, "phase-base", process.env)).toMatchObject({ rootVitestModified: false });
  });

  it.each(["diff", "ls-files"])("retains only the first diagnostic line when the Git %s stream fails", async (failed) => {
    const { at, file, commit } = fixture();
    file("README.md", "An ordinary project\n");
    commit();
    vi.mocked(runTool).mockImplementation((command, args, cwd, env) => command === "git" && args[0] === failed
      ? Promise.resolve({ exitCode: 2, stdout: "", stderr: "  Git input unavailable\ninternal request detail\n" })
      : nativeSpawn.runTool(command, args, cwd, env));
    expect(await changedInputs(at, "phase-base", process.env)).toEqual({ cause: "git failed (Git input unavailable)" });
  });

  it.each(["", "a".repeat(39), "b".repeat(41), "g".repeat(40)])("rejects a successful Git resolution with unusable object identity %j", async (stdout) => {
    const { at } = fixture();
    vi.mocked(runTool).mockResolvedValueOnce(result(`${stdout}\n`));
    expect(await changedInputs(at, "phase-base", process.env)).toEqual({ cause: "--affected phase-base does not resolve to a commit; pass the phase's base.sha" });
    expect(vi.mocked(runTool).mock.calls.map(([, args]) => args[0])).toEqual(["rev-parse"]);
  });

  it("rejects a failed Git resolution even with a valid commit on stdout", async () => {
    const { at, file, commit } = fixture();
    file("README.md", "An ordinary project\n");
    const base = commit();
    file("README.md", "A working tree change\n");
    let resolution: ToolRun | undefined;
    vi.mocked(runTool)
      .mockImplementation(nativeSpawn.runTool)
      .mockImplementationOnce(async (...args) => {
        resolution = await nativeSpawn.runTool(...args);
        return { ...resolution, exitCode: 2 };
      });

    const changed = await changedInputs(at, "phase-base", process.env);
    expect(resolution).toMatchObject(result(`${base}\n`));
    expect(changed).toEqual({ cause: "--affected phase-base does not resolve to a commit; pass the phase's base.sha" });
    expect(vi.mocked(runTool).mock.calls.map(([command, args, cwd]) => [command, args, cwd])).toEqual([
      ["git", ["rev-parse", "--verify", "--quiet", "--end-of-options", "phase-base^{commit}"], at],
    ]);
  });

  it("compares a real SHA-256 manifest against its tagged base", async () => {
    const { at, file, git, commit } = fixture({
      ...process.env, GIT_AUTHOR_DATE: "2026-12-04T08:00:00Z", GIT_COMMITTER_DATE: "2026-12-04T08:00:00Z",
    });
    file(manifest, baseText);
    const base = commit("--object-format=sha256");
    const blob = git("rev-parse", `${base}:${manifest}`).trim();
    expect(git("rev-parse", "--show-object-format").trim()).toBe("sha256");
    expect(base).toMatch(/^[\da-f]{64}$/);
    expect(base).toMatch(/\d/);
    expect(blob).toMatch(/^[\da-f]{64}$/);
    file(manifest, workText);
    const hasManifest = canReadDescriptor(join(at, manifest));

    expect(await changedInputs(at, "phase-base", process.env)).toEqual({
      paths: [manifest],
      manifestChanges: new Map(hasManifest ? [[manifest, { base: baseText, current: workText }]] : []),
      rootVitestModified: false,
    });
    expect(vi.mocked(runTool).mock.calls.map(([, args]) => args)).toEqual([
      ["rev-parse", "--verify", "--quiet", "--end-of-options", "phase-base^{commit}"],
      ["diff", "--name-only", "--no-renames", "--no-ext-diff", "--relative", "-z", base, "--"],
      ["ls-files", "--others", "--exclude-standard", "-z"],
      ...(process.platform === "linux" ? [
        ["--literal-pathspecs", "ls-tree", "-z", base, "--", manifest],
        readIndex,
      ] : []),
      ...(hasManifest ? [["cat-file", "blob", blob]] : []),
    ]);
  });

  it("deduplicates both valid path streams from a SHA-256 base without keeping their trailing separators", async () => {
    const { at } = fixture();
    const commit = "a".repeat(64);
    vi.mocked(runTool)
      .mockResolvedValueOnce(result(`${commit}\n`))
      .mockResolvedValueOnce(result("a-tracked.txt\0repeat.txt\0\0"))
      .mockResolvedValueOnce(result("repeat.txt\0Z-untracked.txt\0"));
    expect(await changedInputs(at, "phase-base", process.env)).toEqual({
      paths: ["Z-untracked.txt", "a-tracked.txt", "repeat.txt"], manifestChanges: new Map(), rootVitestModified: false,
    });
    expect(vi.mocked(runTool).mock.calls[1]?.[1]).toEqual(["diff", "--name-only", "--no-renames", "--no-ext-diff", "--relative", "-z", commit, "--"]);
  });

  it.each([true, false])("retains reported paths without comparable reads for an unproved checkout (regular file %s)", async (present) => {
    const { at, file } = fixture();
    const path = join(at, "checkout-marker.txt");
    if (present) file("checkout-marker.txt", "An inert checkout marker file\n");
    vi.mocked(runTool)
      .mockResolvedValueOnce(result(`${revision}\n`))
      .mockResolvedValueOnce(result("package.json\0vitest.config.ts\0"))
      .mockResolvedValueOnce(result(""));
    expect(await changedInputs(path, "phase-base", process.env)).toEqual({
      paths: ["package.json", "vitest.config.ts"], manifestChanges: new Map(), rootVitestModified: false,
    });
    expect(vi.mocked(runTool).mock.calls.map(([, args, cwd]) => [args[0], cwd])).toEqual([
      ["rev-parse", path], ["diff", path], ["ls-files", path],
    ]);
  });
});
