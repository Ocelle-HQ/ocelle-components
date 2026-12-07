import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { otherShardSize, plantShards, shardSize } from "../../lib/plant-runner.ts";
import { baseEnv, cleanUp, repo, runGate, storybookInputs, tempDir } from "./workspace.ts";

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
  "packages/tokens/contrast/pairs.json",
  // The element source of the configuration set (005 research.md R-12).
  "packages/elements/src",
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
  const run = (...args: string[]) => runGate("gates/bin/plants.ts", ["--root", root, ...args], { cwd: root, env: baseEnv() });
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
    expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(count)} plants of 18 gates and the registry judged, every plant as expected`], stderr: [] });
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
    expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(count)} plants of 18 gates and the registry judged, every plant as expected`], stderr: [] });
  }, timeout);

  it("--verdict uses visible inventory with comments, examples, quoted names and escaped descriptions", async () => {
    const { root, count, verdict } = await contractVerdict();
    const path = join(root, contractPath);
    const example = "## Helper jobs\nGate IDs: +3\n| fake | table |\n| --- | --- |";
    const visible = readFileSync(path, "utf8")
      .replace("Gate IDs: 18", `<!--\n${example}\n-->\n\n\`\`\`md\n${example}\n<!-- literal inside the fence\n\`\`\`\n\n    ${example.replaceAll("\n", "\n    ")}\n\nGate IDs: 18`)
      .replace("`pnpm run gate:typecheck` | |", "`pnpm run gate:typecheck` | callable `inputs.base \\|\\| github.event.pull_request.base.sha` and \\<!-- literal marker |")
      .replaceAll("\n", "\r\n");
    write(path, visible);
    const workflow = join(root, workflowPath);
    write(workflow, readFileSync(workflow, "utf8").replace("    name: Typecheck", '    name: "Typecheck" # exact spelling').replace("    name: Code lint", "    'name': 'Code lint'"));
    expect(await verdict()).toEqual({ code: 0, stdout: [`plants: ${String(count)} plants of 18 gates and the registry judged, every plant as expected`], stderr: [] });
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
    const run = () => runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: root, env: baseEnv() });
    const control = await run();
    expect({ code: control.code, last: control.stdout.at(-1), times: times(control.stderr) }).toEqual({
      code: 1, last: "plants: 50 problems in 1 plant (affected since HEAD; not the Plants check)", times: [`note: plant time: plants/${name}: <s> s`],
    });
    if (kind === "directory") mkdirSync(override);
    else symlinkSync("missing-contract.md", override);
    const ran = await run();
    expect({ code: ran.code, stdout: ran.stdout, times: times(ran.stderr) }).toEqual({
      code: 1,
      stdout: [...control.stdout.slice(0, -1), `${folder}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ${folder}/ci-checks.md cannot be read)`, "plants: 51 problems in 1 plant (affected since HEAD; not the Plants check)"],
      times: [`note: plant time: plants/${name}: <s> s`],
    });
  }, timeout);

  it(
    "plants --root <tmp> runs each plant form through its gate and judges it",
    async () => {
      const root = plantsRoot();
      const ran = await runGate("gates/bin/plants.ts", ["--root", root], { cwd: tempDir("cwd"), env: baseEnv() });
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
          "plants: 50 problems in 6 plants",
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
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--verdict", tempDir("reports")], { cwd: tempDir("cwd"), env: baseEnv() });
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
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: baseEnv() });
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
          "plants: 50 problems in 1 plant (affected since HEAD; not the Plants check)",
        ],
        stderr: [`note: affected: config-copies/pass-equal-copies, by ${plant}`, "note: plant time: config-copies/pass-equal-copies: <s> s"],
      });
      const unresolved = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "no-such-ref"], { cwd: tempDir("cwd"), env: baseEnv() });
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
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: baseEnv() });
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
          "plants: 50 problems in 2 plants (affected since HEAD; not the Plants check)",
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
      const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD", "--list"], { cwd: tempDir("cwd"), env: baseEnv() });
      expect({ code: ran.code, first: ran.stdout[0], last: ran.stdout.at(-1), stderr: ran.stderr }).toEqual({
        code: 1,
        first: expect.stringMatching(/^specs\/001-repository-foundation\/contracts\/ci-checks\.md: plants: invalid-ci-contract: /) as unknown,
        last: "plants: 51 problems in 0 plants (affected since HEAD; not the Plants check)",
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
        stdout: [`plants: ${String(count)} plants of 18 gates and the registry judged, every plant as expected`],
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
    const ran = await runGate("gates/bin/plants.ts", ["--root", root, "--affected", "HEAD"], { cwd: tempDir("cwd"), env: baseEnv() });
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
