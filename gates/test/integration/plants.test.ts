import { execFileSync } from "node:child_process";
import { chmodSync, closeSync, constants, cpSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import * as fs from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { run as runPlants } from "../../bin/plants.ts";
import { otherShardSize, plantShards, shardSize } from "../../lib/plant-runner.ts";
import { baseEnv, cleanUp, repo, runGate, storybookInputs, tempDir } from "./workspace.ts";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof fs>();
  return { ...actual, open: vi.fn(actual.open), readlink: vi.fn(actual.readlink) };
});

// The engine decision is pinned: the repository's runners hold a container engine, development machines do not, and
// the plant job's verdict must not depend on which side it runs on (076 CI run a05d0d7d5, plants.test cases).
const plantsEnv = (): Record<string, string> => ({ ...baseEnv(), OCELLE_VISUAL_ENGINE: "missing" });

// The plant job end to end (research.md R-08 kind 3, R-10; phase 4 review round 1, R1-09 and R1-11):
// `gates/bin/plants.ts --root <tmp>` from a different working directory, on a temporary repository that holds the
// repository's registry, workflow, gate scripts and configuration set (node_modules linked) and the plants of
// gates/test/fixtures/plants-root/: one plant of each plant form (repo-tree, commit-repo, workspace and mutation-repo,
// the last presenting an unresolvable --base through its plant.json `base`) and two registry plants, whose gates.json
// and ci.yml the test writes from the repository's. Every plant does what it expects, so the job's only problems are
// the plants the other gates lack.
const timeout = 120_000;
const contractPath = "specs/001-repository-foundation/contracts/ci-checks.md";
const workflowPath = ".github/workflows/ci.yml";
const registryPath = "gates/gates.json";
const plantPath = "gates/plants";
const copied = [
  "gates/gates.json",
  ".github/workflows/ci.yml",
  contractPath,
  "gates/bin",
  "gates/lib",
  "gates/eslint",
  "gates/stylelint",
  "package.json",
  "pnpm-workspace.yaml",
  "tsconfig.base.json",
  "tsconfig.json",
  "eslint.config.ts",
  "eslint.test.config.ts",
  "stylelint.config.ts",
  "vitest.config.ts",
  "vitest.mutation.config.ts",
  "stryker.config.json",
  // The element mutation configuration of the configuration set (005 research.md R-12).
  "stryker.elements.config.json",
  "vitest.mutation.elements.config.ts",
  ...["tokens", "styles", "elements"].flatMap((name) => [`packages/${name}/package.json`, `packages/${name}/tsconfig.json`]),
  // The token files of the configuration set (002 contracts/gates.md § Configuration set).
  "packages/tokens/src/source.ts",
  "packages/tokens/src/overrides.ts",
  "packages/tokens/src/generate.ts",
  "packages/tokens/src/index.ts",
  "packages/tokens/contrast/pairs.json",
  // The element source of the configuration set (005 research.md R-12).
  "packages/elements/src",
  // The architecture inventory of the configuration set (076 contracts/architecture-gate.md): the plant repository
  // builder requires it in the root, so the temporary root copies it too.
  "packages/elements/architecture",
  // The Storybook workspace inputs of the configuration set (006 research.md R-16).
  ...storybookInputs,
];
const kinds = ["fail", "pass", "error"] as const;

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function plantsRoot(): string {
  const root = tempDir("plants-root");
  cpSync(join(repo, "gates/test/fixtures/plants-root"), root, { recursive: true });
  for (const path of copied) cpSync(join(repo, path), join(root, path), { recursive: true });
  symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  symlinkSync(realpathSync(join(repo, "storybook/node_modules")), join(root, "storybook/node_modules"), "dir");
  const registryText = readFileSync(join(repo, "gates/gates.json"), "utf8");
  const workflow = readFileSync(join(repo, ".github/workflows/ci.yml"), "utf8");
  const withoutCsp = (JSON.parse(registryText) as { id: string }[]).filter((gate) => gate.id !== "csp");
  write(join(root, "gates/plants/plants/pass-matching/gates.json"), registryText);
  write(join(root, "gates/plants/plants/pass-matching/ci.yml"), workflow);
  write(join(root, "gates/plants/plants/pass-matching/ci-checks.md"), readFileSync(join(root, contractPath), "utf8"));
  write(join(root, "gates/plants/plants/fail-gate-without-entry/gates.json"), JSON.stringify(withoutCsp));
  write(join(root, "gates/plants/plants/fail-gate-without-entry/ci.yml"), workflow);
  return root;
}

/** The missing-plant lines of a gate that has only the plants of the kinds `present`. */
function missing(id: string, present: readonly string[]): string[] {
  return kinds.filter((kind) => !present.includes(kind)).map((kind) => `gates/plants/${id}: plants: missing-plant: gate ${id} has no ${kind} plant`);
}

/** The plants of plantsRoot() as `<gate>/<case>`, each one the job judges. */
const rootPlants = ["config-copies/pass-equal-copies", "mutation/error-unresolvable-base", "pins/error-invalid-json", "plants/fail-gate-without-entry", "plants/pass-matching", "signoff/fail-no-trailer"];

/** Plan decision 24: a stderr line of a plant's time, with its seconds written `<s>`; any other line as it is. */
function timeless(line: string): string {
  return line.replace(/^(note: plant time: [a-z0-9-]+\/[a-z0-9-]+): \d+\.\d s$/, "$1: <s> s");
}

/** The stderr lines of the plant times, sorted (plants of other gates run at once, so their order is not fixed). */
function times(stderr: readonly string[]): string[] {
  return stderr.map(timeless).filter((line) => line.startsWith("note: plant time: ")).sort();
}

/** Observe this fixture's descriptor support independently of the selector, without reading file contents. */
function descriptorAccess(root: string, relative: string): { openedLeaf: boolean; canLocate: boolean } {
  if (process.platform !== "linux") return { openedLeaf: false, canLocate: false };
  const opened: [number, string][] = [];
  const segments = relative.split("/");
  let openedLeaf = false;
  try {
    let at = realpathSync(root);
    let fd = openSync(at, constants.O_RDONLY | constants.O_DIRECTORY);
    opened.push([fd, at]);
    for (const [index, segment] of segments.entries()) {
      const directory = index < segments.length - 1;
      fd = openSync(join("/proc/self/fd", String(fd), segment), constants.O_RDONLY | (directory ? constants.O_DIRECTORY : constants.O_NONBLOCK));
      at = join(at, segment);
      opened.push([fd, at]);
    }
    openedLeaf = true;
    return { openedLeaf, canLocate: opened.every(([handle, expected]) => readlinkSync(`/proc/self/fd/${String(handle)}`) === expected) };
  } catch {
    return { openedLeaf, canLocate: false };
  } finally {
    for (const [fd] of opened.reverse()) closeSync(fd);
  }
}

function selectionRoot(nested = false) {
  const checkout = tempDir("plants-select");
  const root = nested ? join(checkout, "nested") : checkout;
  const registry = "gates/gates.json";
  const workflow = ".github/workflows/ci.yml";
  const contract = "specs/001-repository-foundation/contracts/ci-checks.md";
  const manifest = "packages/elements/package.json";
  for (const path of [registry, workflow, contract, "package.json", manifest, "vitest.config.ts"]) {
    write(join(root, path), readFileSync(join(repo, path), "utf8"));
  }
  write(join(root, ".gitignore"), "*.ignored\n");
  const gates = (JSON.parse(readFileSync(join(root, registry), "utf8")) as { id: string }[]).map(({ id }) => id);
  for (const gate of [...gates, "plants"]) {
    for (const kind of gate === "plants" ? ["fail", "pass"] : kinds) {
      const folder = join(root, `gates/plants/${gate}/${kind}-sample`);
      const outcome = kind === "error" ? { cause: "a sample error" } : kind === "fail" ? { findings: [{ location: "sample.ts:1", rule: "sample" }] } : {};
      write(join(folder, "plant.json"), JSON.stringify({ expect: kind, why: "A valid case for selection", ...outcome }));
      if (gate === "axe") write(join(folder, "delta.json"), '{"exceptions":"repository"}');
    }
  }
  for (const [path, file] of [[registry, "gates.json"], [workflow, "ci.yml"], [contract, "ci-checks.md"]] as const) {
    write(join(root, "gates/plants/plants/pass-sample", file), readFileSync(join(root, path), "utf8"));
  }
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), encoding: "utf8" });
  if (nested) write(join(checkout, "package.json"), '{"name":"unrelated-parent"}');
  git("-C", checkout, "init", "-q");
  git("-C", checkout, "add", "-A");
  git("commit", "-qm", "selection root");
  git("tag", "phase-base");
  const run = (...args: readonly string[]) => runGate("gates/bin/plants.ts", ["--root", root, ...args], { cwd: root, env: plantsEnv() });
  const list = () => run("--affected", "phase-base", "--list");
  const count = gates.length * kinds.length + 2;
  const listed = (selected: number, stderr: readonly string[]) => ({ code: 0, stdout: [`plants: affected since phase-base: ${String(selected)} of ${String(count)} plants selected, none judged (--list)`], stderr });
  const full = (path: string) => listed(count, [`note: affected: every plant, by ${path} (not mapped)`]);
  // Keep the assertion unconditional. Only expected output for a comparison depends on the probe.
  const compared = (path: string): typeof listed => descriptorAccess(root, path).canLocate ? listed : () => full(path);
  return { root, git, run, list, listed, full, compared, count, manifest };
}

async function contractVerdict() {
  const root = tempDir("plants-contract");
  for (const path of [registryPath, workflowPath, contractPath, plantPath]) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    cpSync(join(repo, path), join(root, path), { recursive: true });
  }
  const registry = JSON.parse(readFileSync(join(root, registryPath), "utf8")) as { id: string }[];
  const cases = [...registry.map(({ id }) => id), "plants"].flatMap((id) =>
    readdirSync(join(root, plantPath, id), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => `${id}/${name}`));
  const positions = plantShards(cases, shardSize, otherShardSize);
  const reports = tempDir("plants-contract-reports");
  const run = (...args: string[]) => runGate("gates/bin/plants.ts", ["--root", root, ...args], { cwd: root, env: plantsEnv() });
  const plan = await run("--plan");
  expect(plan).toEqual({ code: 0, stdout: [JSON.stringify(positions.map((_, index) => index + 1))], stderr: [] });
  for (const [index, assigned] of positions.entries()) {
    const plants = assigned.map((plant) => ({ plant, asExpected: true, lines: [], seconds: 0 }));
    write(join(reports, `${String(index + 1)}.json`), JSON.stringify({ shard: index + 1, of: positions.length, plants, skipped: [], notRun: [] }));
  }
  const verdict = () => run("--verdict", reports);
  expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(cases.length)} plants of ${String(registry.length)} gates and the registry judged, every plant as expected`], stderr: [] });
  return { root, count: cases.length, verdict };
}

afterEach(cleanUp);

describe("plant job (gates/bin/plants.ts)", () => {
  it("--affected compares the resolved Git base with effective contents beyond the staged manifest", async () => {
    const { root, git, list, listed: ordinaryListing, full, compared } = selectionRoot(true);
    const path = join(root, "package.json");
    const baseText = readFileSync(path, "utf8");
    const metadata = ["{", '  "description": "Records for operators",', ...baseText.split("\n").slice(1)].join("\n");
    let listed = ordinaryListing;
    expect(await list()).toEqual(listed(0, []));
    write(path, metadata);
    git("add", "package.json");
    listed = compared("package.json");
    expect(await list()).toEqual(listed(0, []));
    write(path, metadata.replace('"private": true', '"private": false'));
    expect(await list()).toEqual(full("package.json"));
    write(path, baseText);
    expect(await list()).toEqual(ordinaryListing(0, []));
    git("reset", "--quiet", "phase-base", "--", "package.json");
    const stagedMaterial = baseText.replace('"private": true', '"private": false');
    write(path, stagedMaterial);
    git("add", "package.json");
    write(path, metadata);
    expect(await list()).toEqual(listed(0, []));
  }, timeout);

  it("--affected binds the nested Git manifest and selects narrow or full from its actual working bytes", async () => {
    const { root, git, list, compared, full, manifest } = selectionRoot(true);
    const at = join(root, manifest);
    const original = {
      name: "@ocelle/elements",
      type: "module",
      version: "1.0.0",
      exports: { ".": "./dist/index.js" },
      publishConfig: { access: "public", registry: "https://example.invalid/" },
    };
    const additive = { ...original, exports: { ...original.exports, "./ocelle-probe.js": "./dist/ocelle-probe.js" } };
    const invalidPublishConfig = { ...original.publishConfig, registry: false };
    const originalBytes = JSON.stringify(original);
    const additiveBytes = JSON.stringify(additive);
    const invalidBytes = JSON.stringify({ ...additive, publishConfig: invalidPublishConfig });
    write(at, originalBytes);
    git("add", "--", manifest);
    git("commit", "-qm", "Pin approved manifest fields");
    git("tag", "-f", "phase-base");

    const prefix = git("rev-parse", "--show-prefix").trim();
    const base = git("rev-parse", "--verify", "phase-base^{commit}").trim();
    const trackedPath = `${prefix}${manifest}`;
    const baseBlob = git("rev-parse", `${base}:${trackedPath}`).trim();
    expect(prefix).toBe("nested/");
    expect(base).toBe(git("rev-parse", "HEAD").trim());
    expect(git("-C", "..", "ls-tree", base, "--", trackedPath).trim()).toBe(`100644 blob ${baseBlob}\t${trackedPath}`);

    write(at, invalidBytes);
    git("add", "--", manifest);
    const stagedBlob = git("-C", "..", "rev-parse", `:${trackedPath}`).trim();
    write(at, additiveBytes);
    expect(new Set([baseBlob, stagedBlob, git("hash-object", at).trim()]).size).toBe(3);
    expect(git("diff", "--name-only", "--relative", base, "--").trim()).toBe(manifest);
    expect([
      git("cat-file", "blob", baseBlob),
      git("cat-file", "blob", stagedBlob),
      readFileSync(at, "utf8"),
    ]).toEqual([originalBytes, invalidBytes, additiveBytes]);

    const readers = ["typecheck", "lint", "unit-tests", "mutation", "manifest", "storybook-build", "visual", "axe"];
    const notes = readers.flatMap((gate) => kinds.toSorted().map((kind) => `note: affected: ${gate}/${kind}-sample, by ${manifest}`));
    expect(await list()).toEqual(compared(manifest)(notes.length, notes));
    write(at, invalidBytes);
    expect(await list()).toEqual(full(manifest));

    const description = "Updated Elements metadata";
    write(at, JSON.stringify({ ...original, description }));
    expect(await list()).toEqual(compared(manifest)(0, []));

    // Keep the invalid value unchanged across this pair so only its admission could narrow the result.
    const invalidBase = { ...original, publishConfig: invalidPublishConfig };
    write(at, JSON.stringify(invalidBase));
    git("add", "--", manifest);
    git("commit", "-qm", "Pin invalid publish config for the comparison control");
    git("tag", "-f", "phase-base");
    write(at, JSON.stringify({ ...invalidBase, description }));
    expect(await list()).toEqual(full(manifest));
  }, timeout);

  it("--affected lists only the four actual root Vitest readers and leaves required registry validation live", async () => {
    const { root, run, list, compared, count } = selectionRoot();
    const path = join(root, "vitest.config.ts");
    write(path, `${readFileSync(path, "utf8")}\n// A root Vitest edit\n`);
    write(join(root, "README.md"), "New root guidance\n");
    write(join(root, "packages/elements/CHANGELOG.md"), "A package changelog\n");
    write(join(root, "gates/test/probe.test.ts"), "Independent test path\n");
    write(join(root, "new.ignored"), "Ignored\n");
    const notes = ["typecheck", "lint", "unit-tests", "mutation"].flatMap((gate) => kinds.toSorted().map((kind) => `note: affected: ${gate}/${kind}-sample, by vitest.config.ts`));
    const listed = compared("vitest.config.ts");
    expect(await list()).toEqual(listed(notes.length, notes));
    const workflow = join(root, ".github/workflows/ci.yml");
    write(path, readFileSync(join(repo, "vitest.config.ts"), "utf8"));
    write(workflow, readFileSync(workflow, "utf8").replace("--verdict storybook/.visual/plant-shards", "--affected HEAD --verdict storybook/.visual/plant-shards"));
    const drift = await list();
    expect({ code: drift.code, stdout: drift.stdout, stderr: drift.stderr }).toEqual({
      code: 1,
      stdout: [expect.stringMatching(/^\.github\/workflows\/ci\.yml: plants: affected-in-ci: /), "plants: 1 problem in 0 plants (affected since phase-base; not the Plants check)"],
      stderr: ["note: affected: plants/fail-sample, by .github/workflows/ci.yml", "note: affected: plants/pass-sample, by .github/workflows/ci.yml"],
    });
    write(workflow, readFileSync(join(repo, ".github/workflows/ci.yml"), "utf8"));
    expect(await run("--affected", "phase-base")).toEqual({ code: 0, stdout: [`plants: affected since phase-base: no plant selected, 0 of ${String(count)} plants judged; not the Plants check`], stderr: [] });
  }, timeout);

  it("--affected keeps unproved manifest sides and unrelated unknown paths on the full path", async () => {
    const { root, list, full, compared, manifest } = selectionRoot();
    const path = join(root, manifest);
    const baseText = readFileSync(path, "utf8");
    write(path, `${baseText}\n`);
    const listed = compared(manifest);
    expect(await list()).toEqual(listed(0, []));
    write(path, "{bad json");
    expect(await list()).toEqual(full(manifest));
    rmSync(path);
    expect(await list()).toEqual(full(manifest));
    const external = join(tempDir("manifest-target"), "package.json");
    write(external, `${baseText}\n`);
    symlinkSync(external, path);
    expect(await list()).toEqual(full(manifest));
    rmSync(path);
    write(path, `${baseText}\n`);
    chmodSync(path, 0o755);
    expect(await list()).toEqual(full(manifest));
    chmodSync(path, 0o644);
    const canLocateManifest = descriptorAccess(root, manifest).canLocate;
    write(join(root, "packages/new/package.json"), '{"name":"new","type":"module"}');
    expect(await list()).toEqual(full(canLocateManifest ? "packages/new/package.json" : manifest));
    rmSync(join(root, "packages/new"), { recursive: true });
    write(join(root, "zz-unknown.txt"), "Unknown\n");
    expect(await list()).toEqual(full(canLocateManifest ? "zz-unknown.txt" : manifest));
  }, timeout);

  it("--affected accepts exactly the PR #82 literal export additions through the real CLI", async () => {
    const { root, git, list, compared, manifest } = selectionRoot();
    const at = join(root, manifest);
    const current = readFileSync(at, "utf8");
    const data = JSON.parse(current) as { exports: Record<string, string> };
    const entries = ["data-table", "event-timeline", "timeline-event", "evidence-chain", "evidence-step"].map((name) => `./ocelle-${name}.js`);
    expect(entries.map((entry) => data.exports[entry])).toEqual(entries.map((entry) => `./dist/${entry.slice(2)}`));
    const previous = Object.fromEntries(Object.entries(data.exports).filter(([entry]) => !entries.includes(entry)));
    write(at, JSON.stringify({ ...data, exports: previous }));
    git("add", manifest);
    git("commit", "-qm", "Before the PR #82 exports");
    git("tag", "-f", "phase-base");
    write(at, current);
    const readers = ["typecheck", "lint", "unit-tests", "mutation", "manifest", "storybook-build", "visual", "axe"];
    const notes = readers.flatMap((gate) => kinds.toSorted().map((kind) => `note: affected: ${gate}/${kind}-sample, by ${manifest}`));
    const listed = compared(manifest);
    expect(await list()).toEqual(listed(notes.length, notes));
  }, timeout);

  it.each(["packages/elements/package.json", "vitest.config.ts"])(
    "--affected lists %s narrowly only when the opened input is bound to the checkout",
    async (path) => {
      const { root, listed, full } = selectionRoot(true);
      const at = join(realpathSync(root), path);
      const current = `${readFileSync(at, "utf8")}\n`;
      const actual = await vi.importActual<typeof fs>("node:fs/promises");
      write(at, current);
      const info = lstatSync(at);
      const exactInfo = lstatSync(at, { bigint: true });
      const contents = path.endsWith("package.json");
      const { openedLeaf, canLocate } = descriptorAccess(root, path);
      const list = async (verified: boolean, observationAvailable = true) => {
        const stdout: string[] = [];
        const stderr: string[] = [];
        const readFile = vi.fn(() => Promise.resolve(Buffer.from(current)));
        const close = vi.fn(() => Promise.resolve());
        // Fictional descriptor and location evidence. The real filesystem is never moved or redirected.
        const file = {
          fd: 1_000_001,
          stat: (options?: { bigint?: boolean }) => Promise.resolve(options?.bigint === true ? exactInfo : info),
          readFile, close,
        } as unknown as FileHandle;
        const opened = vi.mocked(fs.open);
        const location = vi.mocked(fs.readlink);
        opened.mockImplementation((name, flags, mode) => typeof name === "string" && basename(name) === basename(path)
          ? Promise.resolve(file) : actual.open(name, flags, mode));
        location.mockImplementation(async (name, options) => {
          if (name !== `/proc/self/fd/${String(file.fd)}`) return actual.readlink(name, options);
          if (!observationAvailable) throw new Error("descriptor observation unavailable");
          return verified ? at : join(root, "unbound-observation", basename(path));
        });
        try {
          const code = await runPlants(["--root", root, "--affected", "phase-base", "--list"], {
            cwd: root, env: plantsEnv(), out: (line) => stdout.push(line), err: (line) => stderr.push(line),
          });
          return { code, stdout, stderr, reads: readFile.mock.calls.length, closes: close.mock.calls.length };
        } finally {
          opened.mockImplementation(actual.open);
          location.mockImplementation(actual.readlink);
        }
      };
      const notes = contents ? [] : ["typecheck", "lint", "unit-tests", "mutation"].flatMap((gate) => kinds.toSorted().map((kind) => `note: affected: ${gate}/${kind}-sample, by ${path}`));
      const unproved = { ...full(path), reads: 0, closes: openedLeaf ? 1 : 0 };
      expect([await list(true), await list(false)]).toEqual([
        canLocate ? { ...listed(notes.length, notes), reads: contents ? 1 : 0, closes: 1 } : unproved,
        unproved,
      ]);
      expect(await list(true, false)).toEqual(unproved);
    },
    timeout,
  );

  it.each([
    { form: "a continued plain scalar", replacement: "    name: Typecheck\n      after renaming" },
    { form: "a folded block", replacement: "    name: >-\n      Typecheck\n      after renaming" },
    { form: "a multiline single-quoted scalar", replacement: "    name: 'Typecheck\n      after renaming'" },
    { form: "a multiline double-quoted scalar", replacement: '    name: "Typecheck\n      after renaming"' },
  ])("--verdict rejects a required name changed by $form with all reports passing", async ({ replacement }) => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, workflowPath);
    write(path, readFileSync(path, "utf8").replace("    name: Typecheck", replacement));
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${workflowPath}: plants: ci-check-name: CI job typecheck must have a static name`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);

  it.each([
    { variant: "all inventory commented out", hide: (text: string) => text.replace("## Required checks", "<!--\n## Required checks").replace("## Workflow setup and ruleset", "-->\n\n## Workflow setup and ruleset"), problem: "## Required checks must appear exactly once" },
    { variant: "both tables indented as code", hide: (text: string) => text.replace(/^\|/gm, "    |"), problem: "Required checks has no matching table header" },
    { variant: "only the counts commented out", hide: (text: string) => text.replace(/^(Gate IDs|Required check names): .+$/gm, "<!--\n$&\n-->"), problem: "Gate IDs must appear once before the table as a canonical nonnegative decimal integer" },
  ])("--verdict rejects $variant with all reports passing", async ({ hide, problem }) => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    write(path, hide(readFileSync(path, "utf8")));
    expect(await verdict()).toEqual({ code: 1, stdout: [`${contractPath}: plants: invalid-ci-contract: ${problem}`, `plants: 1 problem in ${String(count)} plants`], stderr: [] });
  }, timeout);

  it.each([
    {
      variant: "a comment splitting the required heading marker",
      original: "## Required checks",
      replacement: "#<!-- separator --># Required checks",
      problem: "## Required checks must appear exactly once",
    },
    {
      variant: "a comment inside the required table delimiter",
      original: "| --- | --- | --- | --- |",
      replacement: "| --- | --- | <!-- separator --> --- | --- |",
      problem: "Required checks has a malformed table delimiter",
    },
  ])("--verdict rejects $variant with all reports passing", async ({ original, replacement, problem }) => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    write(path, readFileSync(path, "utf8").replace(original, replacement));
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${contractPath}: plants: invalid-ci-contract: ${problem}`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);

  it("--verdict accepts inline comments in the heading text and a descriptive cell", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const commented = readFileSync(path, "utf8")
      .replace("## Required checks", "## Required checks <!-- heading note -->")
      .replace("`pnpm run gate:typecheck` | |", "`pnpm run gate:typecheck` <!-- job note --> | |");
    write(path, commented);
    expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(count)} plants of 19 gates and the registry judged, every plant as expected`], stderr: [] });
  }, timeout);

  it.each([
    { side: "before the first pipe", replacement: "\u00a0| --- | --- | --- | --- |" },
    { side: "after the last pipe", replacement: "| --- | --- | --- | --- |\u00a0" },
  ])("--verdict rejects a nonbreaking space $side of the raw delimiter with all reports passing", async ({ replacement }) => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const source = readFileSync(path, "utf8");
    const malformed = source.replace("| --- | --- | --- | --- |\n", `${replacement}\n`);
    expect(malformed).not.toBe(source);
    write(path, malformed);
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${contractPath}: plants: invalid-ci-contract: Required checks has a malformed table delimiter`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);

  it("--verdict rejects an inventory hidden in a raw HTML block with all reports passing", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const source = readFileSync(path, "utf8");
    const hidden = source.replace("## Required checks", "<pre>\n## Required checks").replace("## Helper jobs", "</pre>\n\n## Helper jobs");
    expect(hidden).not.toBe(source);
    write(path, hidden);
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${contractPath}: plants: invalid-ci-contract: ## Required checks must appear exactly once`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);

  it("--verdict accepts a visible aligned inventory near raw and fenced examples", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const visible = readFileSync(path, "utf8")
      .replace("## Required checks", "<PRE class=\"example\">\nVerbatim example\n\n</PRE>\n\n~~~md\n<pre>\n~~~\n\n## Required checks <!-- heading note -->")
      .replace("| --- | --- | --- | --- |", "  | :--- | ---: | :---: | --- |\t")
      .replace("`pnpm run gate:typecheck` | |", "`pnpm run gate:typecheck` | <em>descriptive note</em> <!-- cell note --> |");
    write(path, visible);
    expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(count)} plants of 19 gates and the registry judged, every plant as expected`], stderr: [] });
  }, timeout);

  it("--verdict uses visible inventory with comments, examples, quoted names and escaped descriptions", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const example = "## Helper jobs\nGate IDs: +3\n| fake | table |\n| --- | --- |";
    const visible = readFileSync(path, "utf8")
      .replace("Gate IDs: 19", `<!--\n${example}\n-->\n\n\`\`\`md\n${example}\n<!-- literal inside the fence\n\`\`\`\n\n    ${example.replaceAll("\n", "\n    ")}\n\nGate IDs: 19`)
      .replace("`pnpm run gate:typecheck` | |", "`pnpm run gate:typecheck` | callable `inputs.base \\|\\| github.event.pull_request.base.sha` and \\<!-- literal marker |")
      .replaceAll("\n", "\r\n");
    write(path, visible);
    const workflow = join(root, workflowPath);
    write(workflow, readFileSync(workflow, "utf8").replace("    name: Typecheck", '    name: "Typecheck" # exact spelling').replace("    name: Code lint", "    'name': 'Code lint'"));
    expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(count)} plants of 19 gates and the registry judged, every plant as expected`], stderr: [] });
  }, timeout);

  it("--verdict exits 2 when the required live contract cannot be read", async () => {
    const { root, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    renameSync(path, `${path}.backup`);
    mkdirSync(path);
    expect(await verdict()).toEqual({ code: 2, stdout: [], stderr: [`plants: could not run: ${contractPath} is missing; restore it from git`] });
  }, timeout);

  it.each(["directory", "dangling link"])("--affected rejects a present but unreadable %s override without borrowing the shared contract", async (kind) => {
    const root = plantsRoot();
    const git = (...args: string[]): void => {
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), stdio: "ignore" });
    };
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "-m", "plants root");
    const name = "pass-own-inputs";
    const folder = `${plantPath}/plants/${name}`;
    const override = join(root, folder, "ci-checks.md");
    write(join(root, folder, "plant.json"), JSON.stringify({ expect: "pass", why: "A readable registry and workflow with optional fixture contract" }));
    cpSync(join(root, registryPath), join(root, folder, "gates.json"));
    cpSync(join(root, workflowPath), join(root, folder, "ci.yml"));
    const run = () => runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: root, env: plantsEnv() });
    const control = await run();
    expect({ code: control.code, last: control.stdout.at(-1), times: times(control.stderr) }).toEqual({
      // 076 (#151) registers the architecture gate and the fixture root holds no plants for it, so its three
      // missing-plant findings join the other gates' (50 became 53).
      code: 1, last: "plants: 53 problems in 1 plant (affected since HEAD; not the Plants check)", times: [`note: plant time: plants/${name}: <s> s`],
    });
    if (kind === "directory") mkdirSync(override);
    else symlinkSync("missing-contract.md", override);
    const ran = await run();
    expect({ code: ran.code, stdout: ran.stdout, times: times(ran.stderr) }).toEqual({
      code: 1,
      stdout: [...control.stdout.slice(0, -1), `${folder}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ${folder}/ci-checks.md cannot be read)`, "plants: 54 problems in 1 plant (affected since HEAD; not the Plants check)"],
      times: [`note: plant time: plants/${name}: <s> s`],
    });
  }, timeout);

  it(
    "plants --root <tmp> runs each plant form through its gate and judges it",
    async () => {
      const root = plantsRoot();
      const ran = await runGate("gates/bin/plants.ts", ["--root", root], { cwd: tempDir("cwd"), env: plantsEnv() });
      expect({ code: ran.code, stdout: ran.stdout, stderr: [...ran.stderr].map(timeless).sort() }).toEqual({
        code: 1,
        stdout: [
          ...missing("typecheck", []),
          ...missing("lint", []),
          ...missing("style-lint", []),
          ...missing("unit-tests", []),
          ...missing("test-lint", []),
          ...missing("mutation", ["error"]),
          ...missing("csp", []),
          ...missing("prefix", []),
          ...missing("config-copies", ["pass"]),
          ...missing("pins", ["error"]),
          ...missing("signoff", ["fail"]),
          ...missing("contrast", []),
          ...missing("brand-rules", []),
          ...missing("manifest", []),
          ...missing("storybook-build", []),
          ...missing("visual", []),
          ...missing("axe", []),
          ...missing("sandbox-paths", []),
          ...missing("architecture", []),
          "plants: 53 problems in 6 plants",
        ],
        stderr: rootPlants.map((plant) => `note: plant time: ${plant}: <s> s`),
      });
    },
    timeout,
  );

  // 006 FR-018 and research.md R-07: with no container engine on PATH and no --skip-container, the job runs no visual
  // plant that needs one, names each on stderr, and exits 2 after the other plants, whatever their result.
  it(
    "exits 2 naming each visual plant it could not run when PATH holds neither docker nor podman",
    async () => {
      const root = plantsRoot();
      write(join(root, "gates/plants/visual/fail-needs-engine/plant.json"), JSON.stringify({ expect: "fail", why: "w", findings: [{ location: "a--b/light", rule: "differs" }] }));
      write(join(root, "gates/plants/visual/pass-needs-engine/plant.json"), JSON.stringify({ expect: "pass", why: "w" }));
      const bin = tempDir("bin");
      symlinkSync(execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim(), join(bin, "git"));
      symlinkSync(process.execPath, join(bin, "node"));
      const env: Record<string, string> = { ...baseEnv(), PATH: bin };
      delete env.OCELLE_VISUAL_ENGINE;
      const ran = await runGate("gates/bin/plants.ts", ["--root", root], { cwd: tempDir("cwd"), env });
      expect({ code: ran.code, times: times(ran.stderr), stderr: ran.stderr.filter((line) => !line.startsWith("note: plant time: ")) }).toEqual({
        code: 2,
        times: rootPlants.map((plant) => `note: plant time: ${plant}: <s> s`),
        stderr: [
          "plants: not run (no container engine): gates/plants/visual/fail-needs-engine",
          "plants: not run (no container engine): gates/plants/visual/pass-needs-engine",
          "plants: could not run: no container engine for 2 visual plants; start docker or podman, or run a partial job with --skip-container",
        ],
      });
    },
    timeout,
  );
  // Plan decision 23 (contracts/plants.md § Shards): the Plants check recomputes the partition, so an empty report
  // directory names every shard of the plan. Five visual plant directories (no plant.json, so none runs) give the plan
  // of plantsRoot() six shards at the repository's size 1 (012 research.md R-13; it was 3, plan decision 30): shard 1
  // its other plants, shards 2 to 6 one visual plant each.
  it(
    "--verdict on an empty directory exits 2 naming every shard of the repository's plan",
    async () => {
      const root = plantsRoot();
      for (let index = 1; index <= 5; index += 1) write(join(root, `gates/plants/visual/case-${String(index)}/tree/x.txt`), "x");
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--verdict", tempDir("reports")], { cwd: tempDir("cwd"), env: plantsEnv() });
      expect({ code: ran.code, stderr: ran.stderr }).toEqual({
        code: 2,
        stderr: [1, 2, 3, 4, 5, 6].map((k) => `plants: could not run: shard ${String(k)} of 6 reported no result`),
      });
    },
    timeout,
  );

  // Op 016 (spec.md OR-003, scenarios 6 and 8): the changed paths come from git in the root, against the base given.
  // plantsRoot() is committed as it is, then one plant's plant.json changes in the working tree: only that plant is
  // judged, after the registry check and the structural checks of the whole set (the other gates' missing plants).
  it(
    "--affected HEAD judges only the plant whose plant.json changed since HEAD, and names HEAD in its summary",
    async () => {
      const root = plantsRoot();
      const git = (...args: string[]): void => {
        execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), stdio: "ignore" });
      };
      git("init", "-q");
      git("add", "-A");
      git("commit", "-q", "-m", "plants root");
      const plant = "gates/plants/config-copies/pass-equal-copies/plant.json";
      write(join(root, plant), JSON.stringify({ expect: "pass", why: "Fixture: two equal story configuration copies, changed since HEAD." }));
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: plantsEnv() });
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr.map(timeless) }).toEqual({
        code: 1,
        stdout: [
          ...missing("typecheck", []),
          ...missing("lint", []),
          ...missing("style-lint", []),
          ...missing("unit-tests", []),
          ...missing("test-lint", []),
          ...missing("mutation", ["error"]),
          ...missing("csp", []),
          ...missing("prefix", []),
          ...missing("config-copies", ["pass"]),
          ...missing("pins", ["error"]),
          ...missing("signoff", ["fail"]),
          ...missing("contrast", []),
          ...missing("brand-rules", []),
          ...missing("manifest", []),
          ...missing("storybook-build", []),
          ...missing("visual", []),
          ...missing("axe", []),
          ...missing("sandbox-paths", []),
          ...missing("architecture", []),
          "plants: 53 problems in 1 plant (affected since HEAD; not the Plants check)",
        ],
        stderr: [`note: affected: config-copies/pass-equal-copies, by ${plant}`, "note: plant time: config-copies/pass-equal-copies: <s> s"],
      });
      const unresolved = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "no-such-ref"], { cwd: tempDir("cwd"), env: plantsEnv() });
      expect(unresolved).toEqual({ code: 2, stdout: [], stderr: ["plants: could not run: --affected no-such-ref does not resolve to a commit; pass the phase's base.sha"] });
    },
    timeout,
  );

  // Op 016 (spec.md Edge Cases, OR-003; phase 1 review round 1, R1-01): untracked files that are not ignored count as
  // changed, ignored ones do not. plantsRoot() is committed with a .gitignore, then two plants each get a new untracked
  // file (two, so the NUL split of git's list matters) and a third gets an ignored one: only the two are judged.
  it(
    "--affected HEAD judges the plants that hold an untracked file that is not ignored, and not the plant that holds an ignored one",
    async () => {
      const root = plantsRoot();
      const git = (...args: string[]): void => {
        execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), stdio: "ignore" });
      };
      write(join(root, ".gitignore"), "*.ignored\n");
      git("init", "-q");
      git("add", "-A");
      git("commit", "-q", "-m", "plants root");
      const untracked = ["gates/plants/mutation/error-unresolvable-base/notes.txt", "gates/plants/signoff/fail-no-trailer/notes.txt"];
      for (const path of untracked) write(join(root, path), "An untracked file, not ignored.\n");
      write(join(root, "gates/plants/pins/error-invalid-json/scratch.ignored"), "An ignored file.\n");
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: plantsEnv() });
      expect({ code: ran.code, stdout: ran.stdout, notes: ran.stderr.filter((line) => !line.startsWith("note: plant time: ")), times: times(ran.stderr) }).toEqual({
        code: 1,
        stdout: [
          ...missing("typecheck", []),
          ...missing("lint", []),
          ...missing("style-lint", []),
          ...missing("unit-tests", []),
          ...missing("test-lint", []),
          ...missing("mutation", ["error"]),
          ...missing("csp", []),
          ...missing("prefix", []),
          ...missing("config-copies", ["pass"]),
          ...missing("pins", ["error"]),
          ...missing("signoff", ["fail"]),
          ...missing("contrast", []),
          ...missing("brand-rules", []),
          ...missing("manifest", []),
          ...missing("storybook-build", []),
          ...missing("visual", []),
          ...missing("axe", []),
          ...missing("sandbox-paths", []),
          ...missing("architecture", []),
          "plants: 53 problems in 2 plants (affected since HEAD; not the Plants check)",
        ],
        notes: [`note: affected: mutation/error-unresolvable-base, by ${String(untracked[0])}`, `note: affected: signoff/fail-no-trailer, by ${String(untracked[1])}`],
        times: ["note: plant time: mutation/error-unresolvable-base: <s> s", "note: plant time: signoff/fail-no-trailer: <s> s"],
      });
    },
    timeout,
  );

  // Op 016, operator round 3 of phase 1 (O3-02; spec.md OR-009 and scenario 16): the base resolves, but git diff fails.
  // A junk GIT_INDEX_FILE leaves rev-parse working and makes git diff (and git ls-files) exit 128, so the job must exit
  // 2 naming git's first stderr line, not judge an empty selection and exit 0. The line names the index file in most
  // git versions, so the match leaves that part open.
  it(
    "--affected selects registry cases and reports a malformed current CI contract without a container",
    async () => {
      const root = plantsRoot();
      const git = (...args: string[]): void => {
        execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), stdio: "ignore" });
      };
      git("init", "-q");
      git("add", "-A");
      git("commit", "-q", "-m", "plants root");
      write(join(root, contractPath), "## Required checks\n");
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD", "--list"], { cwd: tempDir("cwd"), env: plantsEnv() });
      expect({ code: ran.code, first: ran.stdout[0], last: ran.stdout.at(-1), stderr: ran.stderr }).toEqual({
        code: 1,
        first: expect.stringMatching(/^specs\/001-repository-foundation\/contracts\/ci-checks\.md: plants: invalid-ci-contract: /) as unknown,
        last: "plants: 54 problems in 0 plants (affected since HEAD; not the Plants check)",
        stderr: ["fail-gate-without-entry", "pass-matching"].map((name) => `note: affected: plants/${name}, by ${contractPath}`),
      });
    },
    timeout,
  );

  it(
    "--affected HEAD exits 2 naming git's first stderr line when git diff fails, and judges no plant",
    async () => {
      const root = plantsRoot();
      const git = (...args: string[]): void => {
        execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), stdio: "ignore" });
      };
      git("init", "-q");
      git("add", "-A");
      git("commit", "-q", "-m", "plants root");
      const junk = join(tempDir("index"), "junk-index");
      writeFileSync(junk, "not an index\n");
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: { ...baseEnv(), GIT_INDEX_FILE: junk } });
      expect(ran).toEqual({
        code: 2,
        stdout: [],
        stderr: [expect.stringMatching(/^plants: could not run: git failed \(fatal: (?:.+: )?index file smaller than expected\)$/)],
      });
    },
    timeout,
  );

  it.each([
    ["uppercase", "a-order-probe.txt", "Z-order-probe.txt"],
    ["supplementary UTF-16 code unit", "\uE000-order-probe.txt", "\u{10000}-order-probe.txt"],
  ])("--affected keeps the %s path first when combining tracked and untracked changes", async (_case, tracked, untracked) => {
    const { root, git, list, full } = selectionRoot();
    write(join(root, tracked), "The tracked selection control.\n");
    git("add", "--", tracked);
    git("commit", "-qm", "record the tracked order control");
    git("tag", "-f", "phase-base");
    write(join(root, tracked), "The changed tracked selection control.\n");
    write(join(root, untracked), "The untracked selection control.\n");
    expect(git("diff", "--name-only", "-z", "phase-base", "--")).toBe(`${tracked}\0`);
    expect(git("ls-files", "--others", "--exclude-standard", "-z")).toBe(`${untracked}\0`);
    expect(await list()).toEqual(full(untracked));
  }, timeout);

  it("--affected preserves the first full fallback with and without root Vitest descriptor proof", async () => {
    const { root, list, full } = selectionRoot();
    const config = "vitest.config.ts";
    const unknown = "zz-order-probe.txt";
    const path = join(root, config);
    write(path, `${readFileSync(path, "utf8")}\n// A root Vitest edit\n`);
    write(join(root, unknown), "A later unmapped selection control.\n");
    const { canLocate } = descriptorAccess(root, config);
    expect(await list()).toEqual(full(canLocate ? unknown : config));

    const actual = await vi.importActual<typeof fs>("node:fs/promises");
    const readlink = vi.mocked(fs.readlink);
    readlink.mockImplementation(async (name, options) => {
      if (typeof name === "string" && name.startsWith("/proc/self/fd/")) throw new Error("descriptor observation unavailable");
      return actual.readlink(name, options);
    });
    try {
      const stdout: string[] = [];
      const stderr: string[] = [];
      const code = await runPlants(["--root", root, "--affected", "phase-base", "--list"], {
        cwd: root, env: plantsEnv(), out: (line) => stdout.push(line), err: (line) => stderr.push(line),
      });
      expect({ code, stdout, stderr }).toEqual(full(config));
    } finally {
      readlink.mockImplementation(actual.readlink);
    }
  }, timeout);

  it("--verdict rejects a bare CR before a raw HTML opener with all reports passing", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const source = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
    const hidden = source.replace("## Required checks", "Example.\r<pre>\n## Required checks")
      .replace("## Helper jobs", "</pre>\n\n## Helper jobs");
    expect(hidden).toContain("Example.\r<pre>\n## Required checks");
    expect(hidden).toContain("</pre>\n\n## Helper jobs");
    expect(hidden.match(/\r/g)).toEqual(["\r"]);

    for (const ending of ["\n", "\r\n"]) {
      write(path, source.replaceAll("\n", ending));
      expect(await verdict()).toEqual({
        code: 0,
        stdout: [`plants: ${String(count)} plants of 19 gates and the registry judged, every plant as expected`],
        stderr: [],
      });

      write(path, hidden.replace("\r", "\n").replaceAll("\n", ending));
      expect(await verdict()).toEqual({
        code: 1,
        stdout: [`${contractPath}: plants: invalid-ci-contract: ## Required checks must appear exactly once`, `plants: 1 problem in ${String(count)} plants`],
        stderr: [],
      });
    }

    write(path, hidden);
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${contractPath}: plants: invalid-ci-contract: CI contract contains a bare carriage return. Use LF or CRLF`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);
});

describe("additional visible CI contract tables", () => {
  const requiredHeader = "Check | Job id | Job runs | Checkout and limits";
  const nextSection = {
    "Required checks": "## Helper jobs",
    "Helper jobs": "## Workflow setup and ruleset",
  } as const;

  function insertExample(path: string, section: keyof typeof nextSection, lines: readonly string[]): void {
    const source = readFileSync(path, "utf8");
    const boundary = `\n${nextSection[section]}\n`;
    const insertion = `\n${lines.join("\n")}\n\n`;
    expect(source.split(boundary)).toHaveLength(2);
    const edited = source.replace(boundary, `${insertion}${nextSection[section]}\n`);
    expect(edited.split(insertion)).toHaveLength(2);
    write(path, edited);
  }

  function requiredExample(leading: string, trailing: string): string[] {
    return [requiredHeader, "--- | --- | --- | ---", "Example | `example` | `true` | Visible row"]
      .map((line) => `${leading}${line}${trailing}`);
  }

  it.each([
    { section: "Required checks", form: "without outer pipes", lines: requiredExample("", "") },
    { section: "Required checks", form: "with trailing pipes only", lines: requiredExample("", " |") },
    { section: "Required checks", form: "with both outer pipes", lines: requiredExample("| ", " |") },
    { section: "Required checks", form: "with leading pipes only", lines: requiredExample("| ", "") },
    { section: "Helper jobs", form: "with optional edges and alignment",
      lines: ["Job id | Runs | Checkout and limits |", ":--- | ---: | :---:", "`example` | `true` | Visible row"] },
  ] as const)("--verdict rejects a second $section table $form", async ({ section, lines }) => {
    const { root, count, verdict } = await contractVerdict();
    insertExample(join(root, contractPath), section, lines);
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${contractPath}: plants: invalid-ci-contract: ${section} must contain only one inventory table`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);

  it("--verdict accepts pipe prose and nonmatching optional-pipe delimiters", async () => {
    const { root, count, verdict } = await contractVerdict();
    insertExample(join(root, contractPath), "Required checks", [
      "Plan | shards | receipt descriptions are ordinary prose.", "",
      requiredHeader, "--- | --- | ---", "",
      "Escaped \\| check | Job id", "--- | --- | ---",
    ]);
    const gates = (JSON.parse(readFileSync(join(root, registryPath), "utf8")) as unknown[]).length;
    expect(await verdict()).toEqual({
      code: 0,
      stdout: [`plants: ${String(count)} plants of ${String(gates)} gates and the registry judged, every plant as expected`],
      stderr: [],
    });
  }, timeout);

  it("--verdict still rejects an open edge on the canonical required header", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const source = readFileSync(path, "utf8");
    const header = `| ${requiredHeader} |\n`;
    const missingEdge = `| ${requiredHeader}\n`;
    expect(source.split(header)).toHaveLength(2);
    const edited = source.replace(header, missingEdge);
    expect(edited.split(missingEdge)).toHaveLength(2);
    write(path, edited);
    expect(await verdict()).toEqual({
      code: 1,
      stdout: [`${contractPath}: plants: invalid-ci-contract: Required checks table row must have outer pipes`, `plants: 1 problem in ${String(count)} plants`],
      stderr: [],
    });
  }, timeout);
});

it("--affected uses a regular or symlinked local registry contract before the shared contract", async () => {
  const root = tempDir("plants-local-override");
  const registry = readFileSync(join(repo, registryPath), "utf8");
  const workflow = readFileSync(join(repo, workflowPath), "utf8");
  const contract = readFileSync(join(repo, contractPath), "utf8");
  write(join(root, registryPath), registry);
  write(join(root, workflowPath), workflow);
  write(join(root, contractPath), contract);
  const matching = `${plantPath}/plants/pass-matching`;
  write(join(root, matching, "plant.json"), JSON.stringify({ expect: "pass", why: "Unselected shared input" }));
  write(join(root, matching, "ci-checks.md"), "A conflicting shared contract.\n");
  write(join(root, plantPath, "plants/fail-marker/plant.json"), JSON.stringify({
    expect: "fail", why: "Unselected registry control", findings: [{ location: "ci-checks.md", rule: "contract-missing-check" }],
  }));
  const name = "plants/pass-local-override";
  const folder = `${plantPath}/${name}`;
  const descriptor = `${folder}/plant.json`;
  const override = join(root, folder, "ci-checks.md");
  write(join(root, descriptor), JSON.stringify({ expect: "pass", why: "A valid local contract" }));
  write(join(root, folder, "gates.json"), registry);
  write(join(root, folder, "ci.yml"), workflow);
  write(override, contract);

  const git = (...args: string[]): void => {
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, env: baseEnv(), stdio: "ignore" });
  };
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "registry inputs");
  write(join(root, descriptor), JSON.stringify({ expect: "pass", why: "Select only the valid local contract" }));
  const missingPlants = (JSON.parse(registry) as { id: string }[]).flatMap(({ id }) => missing(id, []));
  const observe = async () => {
    const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: plantsEnv() });
    return { ...ran, stderr: ran.stderr.map(timeless) };
  };
  const expected = {
    code: 1,
    stdout: [...missingPlants, `plants: ${String(missingPlants.length)} problems in 1 plant (affected since HEAD; not the Plants check)`],
    stderr: [`note: affected: ${name}, by ${descriptor}`, `note: plant time: ${name}: <s> s`],
  };
  expect(await observe()).toEqual(expected);

  unlinkSync(override);
  symlinkSync(join(root, contractPath), override);
  expect(await observe()).toEqual({
    ...expected,
    stderr: [`note: affected: ${name}, by ${folder}/ci-checks.md`, `note: plant time: ${name}: <s> s`],
  });
}, timeout);
