import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { plants, run } from "../bin/plants.ts";
import type { PlantRun, PlantTools } from "../bin/plants.ts";
import type { Context, Io } from "../lib/cli.ts";

// The plant job's own decisions at the edges (FR-025, research.md R-10; phase 4 review round 1, R1-06): the order of
// gates and plants when the file system lists directories in another order, registry plants whose gates.json or
// ci.yml is missing or invalid, the location of a registry plant's findings, and directories of the registry plants
// without a plant.json. The repository is in memory and every gate does what its plant expects.
const registryText = readFileSync(new URL("fixtures/registry/gates.json", import.meta.url), "utf8");
const workflow = readFileSync(new URL("fixtures/registry/ci.yml", import.meta.url), "utf8");
const contract = readFileSync(new URL("fixtures/registry/ci-checks.md", import.meta.url), "utf8");
const contractPath = "specs/001-repository-foundation/contracts/ci-checks.md";
const workflowPath = ".github/workflows/ci.yml";
const gateIds = (JSON.parse(registryText) as { id: string }[]).map((gate) => gate.id);
const fail = (location: string, rule: string): string => JSON.stringify({ expect: "fail", why: "w", findings: [{ location, rule }] });
const pass = JSON.stringify({ expect: "pass", why: "w" });
const error = JSON.stringify({ expect: "error", why: "w", cause: "could not run: x" });

function world(): Map<string, string> {
  const files = new Map<string, string>([
    ["gates/gates.json", registryText],
    [workflowPath, workflow],
    [contractPath, contract],
    ["gates/plants/plants/pass-matching/plant.json", pass],
    ["gates/plants/plants/pass-matching/gates.json", registryText],
    ["gates/plants/plants/pass-matching/ci.yml", workflow],
    ["gates/plants/plants/pass-matching/ci-checks.md", contract],
    ["gates/plants/plants/fail-no-entry/plant.json", fail("gates.json", "no-registry-entry")],
    ["gates/plants/plants/fail-no-entry/gates.json", JSON.stringify((JSON.parse(registryText) as { id: string }[]).filter((gate) => gate.id !== "csp"))],
    ["gates/plants/plants/fail-no-entry/ci.yml", workflow],
  ]);
  for (const id of gateIds) {
    for (const kind of ["fail", "pass", "error"]) files.set(`gates/plants/${id}/${kind}-x/plant.json`, kind === "fail" ? fail("a.ts:1", "r") : kind === "pass" ? pass : error);
  }
  // Every axe plant root carries the repository's exceptions (006 research.md R-16).
  for (const kind of ["fail", "pass", "error"]) files.set(`gates/plants/axe/${kind}-x/delta.json`, JSON.stringify({ exceptions: "repository" }));
  return files;
}

function recorded(gateId: string, plant: string): PlantRun {
  if (plant.includes("/fail-")) return { exit: 1, stdout: [`a.ts:1: ${gateId}: r: m`], stderr: [] };
  if (plant.includes("/pass-")) return { exit: 0, stdout: [], stderr: [] };
  return { exit: 2, stdout: [], stderr: [`${gateId}: could not run: x`] };
}

async function job(files: Map<string, string>, unreadable?: string, reads?: string[]): Promise<{ code: number; out: string[] }> {
  const out: string[] = [];
  const below = (dir: string): string[] => [...files.keys()].filter((path) => path.startsWith(`${dir}/`)).map((path) => path.slice(dir.length + 1));
  const read = (path: string): string | undefined => {
    reads?.push(path);
    return files.get(path);
  };
  const tools: PlantTools = {
    read: (path) => Promise.resolve(read(path)),
    ...(unreadable === undefined ? {} : { readRegistryInput: (path) => {
      const content = read(path);
      return Promise.resolve(path === unreadable ? { cause: `${path} cannot be read` } : content);
    } }),
    dirs: (path) => Promise.resolve([...new Set(below(path).filter((p) => p.includes("/")).map((p) => String(p.split("/")[0])))].sort().reverse()),
    files: (path) => Promise.resolve(below(path)),
    runPlant: (gate, plant) => Promise.resolve(recorded(gate.id, plant)),
  };
  const io: Io = { cwd: "/r", env: {}, out: (line) => out.push(line), err: (line) => out.push(`err ${line}`) };
  const context: Context = { root: "/r", toolCwd: "/r", args: [] };
  return { code: await plants(context, tools, io), out };
}

describe("plants: order", () => {
  it("names problems by gate in registry order and by plant in name order, whatever order the directories come in", async () => {
    const files = world();
    for (const id of ["lint", "csp"]) {
      files.set(`gates/plants/${id}/fail-b/plant.json`, "{");
      files.set(`gates/plants/${id}/fail-a/plant.json`, "{");
    }
    files.set("gates/plants/zz/x/plant.json", pass);
    files.set("gates/plants/aa/x/plant.json", pass);
    const { code, out } = await job(files);
    expect({ code, out: out.map((line) => line.replace(/ \(.*\)$/, "")) }).toEqual({
      code: 1,
      out: [
        "gates/plants/aa: plants: unknown-gate: plants of aa, which has no registry entry",
        "gates/plants/zz: plants: unknown-gate: plants of zz, which has no registry entry",
        "gates/plants/lint/fail-a/plant.json: plants: invalid-plant: plant.json is not valid JSON",
        "gates/plants/lint/fail-b/plant.json: plants: invalid-plant: plant.json is not valid JSON",
        "gates/plants/csp/fail-a/plant.json: plants: invalid-plant: plant.json is not valid JSON",
        "gates/plants/csp/fail-b/plant.json: plants: invalid-plant: plant.json is not valid JSON",
        "plants: 6 problems in 60 plants",
      ],
    });
  });
});

describe("plants: registry plants", () => {
  it.each([
    { missing: "gates.json", cause: "plants: could not run: gates.json is missing" },
    { missing: "ci.yml", cause: "plants: could not run: ci.yml is missing" },
  ])("reports a registry plant without its $missing as broken", async ({ missing, cause }) => {
    const files = world();
    files.delete(`gates/plants/plants/pass-matching/${missing}`);
    expect((await job(files)).out).toEqual([
      `gates/plants/plants/pass-matching: plants: not-accepted: expected exit 0 with no finding, got exit 2 (${cause})`,
      "plants: 1 problem in 56 plants",
    ]);
  });

  it("reports a registry plant with an invalid gates.json as broken, naming the problem", async () => {
    const files = world();
    files.set("gates/plants/plants/pass-matching/gates.json", "{}");
    expect((await job(files)).out).toEqual([
      "gates/plants/plants/pass-matching: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: gates.json is not a list of gates)",
      "plants: 1 problem in 56 plants",
    ]);
  });

  it("locates a registry plant's findings at its gates.json and ci.yml", async () => {
    const files = world();
    const withoutPins = workflow.replace(/\n {2}pins:\n(?: {4}.*\n)*/, "\n");
    files.set("gates/plants/plants/fail-no-job/plant.json", fail("ci.yml", "no-ci-job"));
    files.set("gates/plants/plants/fail-no-job/gates.json", registryText);
    files.set("gates/plants/plants/fail-no-job/ci.yml", withoutPins);
    expect(await job(files)).toEqual({ code: 0, out: ["plants: 57 plants of 18 gates and the registry judged, every plant as expected"] });
  });

  it("skips a directory of the registry plants without a plant.json, and needs a registry fail plant", async () => {
    const files = world();
    files.set("gates/plants/plants/notes/README.md", "x");
    for (const name of ["plant.json", "gates.json", "ci.yml"]) files.delete(`gates/plants/plants/fail-no-entry/${name}`);
    expect((await job(files)).out).toEqual(["gates/plants/plants: plants: missing-plant: the registry check has no fail plant", "plants: 1 problem in 55 plants"]);
  });

  it("judges a contract-only registry plant against the matching fixture and calls its one seeded finding", async () => {
    const files = world();
    const folder = "gates/plants/plants/fail-contract";
    files.set(`${folder}/plant.json`, fail("ci-checks.md", "contract-missing-check"));
    files.set(`${folder}/ci-checks.md`, contract.replace(/^\| Typecheck .*\n/m, ""));
    expect(await job(files)).toEqual({ code: 0, out: ["plants: 57 plants of 18 gates and the registry judged, every plant as expected"] });
  });

  it("reports a missing shared contract for a complete local registry and workflow pair", async () => {
    const files = world();
    files.delete("gates/plants/plants/pass-matching/ci-checks.md");
    expect((await job(files)).out).toContain(
      "gates/plants/plants/pass-matching: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ci-checks.md is missing)",
    );
  });

  it.each(["gates.json", "ci.yml", "ci-checks.md"])("names the unreadable fixture input %s", async (name) => {
    const files = world();
    const folder = "gates/plants/plants/pass-own-inputs";
    files.set(`${folder}/plant.json`, pass);
    files.set(`${folder}/gates.json`, registryText);
    files.set(`${folder}/ci.yml`, workflow);
    files.set(`${folder}/ci-checks.md`, contract);
    const path = `${folder}/${name}`;
    const ran = await job(files, path);
    expect(ran).toEqual({
      code: 1,
      out: [`${folder}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ${path} cannot be read)`, "plants: 1 problem in 57 plants"],
    });
  });

  it("names the unreadable shared contract when the local override is absent", async () => {
    const files = world();
    const folder = "gates/plants/plants/pass-uses-shared-contract";
    files.set(`${folder}/plant.json`, pass);
    files.set(`${folder}/gates.json`, registryText);
    files.set(`${folder}/ci.yml`, workflow);
    const shared = "gates/plants/plants/pass-matching/ci-checks.md";
    const ran = await job(files, shared);
    const cause = `plants: could not run: ${shared} cannot be read`;
    expect(ran).toEqual({
      code: 1,
      out: [
        `gates/plants/plants/fail-no-entry: plants: not-caught: expected exit 1 with the plant's 1 finding, got exit 2 (${cause})`,
        ...["gates/plants/plants/pass-matching", folder].map((path) => `${path}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (${cause})`),
        "plants: 3 problems in 57 plants",
      ],
    });
  });
});

describe("plants: live CI contract", () => {
  it.each([
    {
      label: "a missing required row with the current counts intact",
      text: contract.replace(/^\| Typecheck .*\n/m, ""),
      findings: ["contract-missing-check: required row for typecheck (Typecheck) is missing"],
    },
    {
      label: "a changed required ID",
      text: contract.replace("`typecheck`", "`type-checker`"),
      findings: ["contract-missing-check: required row for typecheck (Typecheck) is missing", "contract-extra-check: required row for type-checker is not registered"],
    },
    {
      label: "a changed required label",
      text: contract.replace("| Typecheck |", "| Types checked |"),
      findings: ['contract-check-name: typecheck is documented as "Types checked", expected "Typecheck"'],
    },
    {
      label: "a missing required Plants verdict",
      text: contract.replace(/^\| Plants .*\n/m, ""),
      findings: ["contract-missing-check: required row for plants (Plants) is missing"],
    },
    {
      label: "a stale gate count with every row present",
      text: contract.replace("Gate IDs: 18", "Gate IDs: 17"),
      findings: ["contract-gate-count: Gate IDs is 17, expected 18"],
    },
    {
      label: "a stale required count with escaped description pipes, CRLF and historical counts",
      text: contract.replace("Required check names: 19", "Required check names: 18").replaceAll("\n", "\r\n"),
      findings: ["contract-required-count: Required check names is 18, expected 19"],
    },
    {
      label: "a missing helper row",
      text: contract.replace(/^\| `mutation-plan` .*\n/m, ""),
      findings: ["contract-missing-helper: helper row for mutation-plan is missing"],
    },
    {
      label: "an extra helper row",
      text: contract.replace("## Historical notes", "| `unused` | Describe the command | |\n\n## Historical notes").replace("| `plants-shard` | Describe the command | |\n\n", "| `plants-shard` | Describe the command | |\n"),
      findings: ["contract-extra-helper: helper row for unused is not declared"],
    },
  ])("identifies $label", async ({ text, findings }) => {
    const files = world();
    files.set(contractPath, text);
    expect(await job(files)).toEqual({
      code: 1, out: [...findings.map((line) => `${contractPath}: plants: ${line}`),
        `plants: ${String(findings.length)} ${findings.length === 1 ? "problem" : "problems"} in 56 plants`],
    });
  });

  it.each([
    { label: "a signed count", text: contract.replace("Gate IDs: 18", "Gate IDs: +18"), problem: /Gate IDs/ },
    { label: "a leading zero", text: contract.replace("Gate IDs: 18", "Gate IDs: 018"), problem: /Gate IDs/ },
    { label: "an unsafe integer", text: contract.replace("Gate IDs: 18", "Gate IDs: 9007199254740992"), problem: /Gate IDs/ },
    { label: "count punctuation", text: contract.replace("Required check names: 19", "Required check names: 19."), problem: /Required check names/ },
    { label: "a duplicate count", text: contract.replace("Gate IDs: 18", "Gate IDs: 18\nGate IDs: 18"), problem: /Gate IDs/ },
    { label: "a missing count", text: contract.replace("Required check names: 19\n", ""), problem: /Required check names/ },
    { label: "a count after the table", text: contract.replace("Gate IDs: 18\n", "").replace("## Helper jobs", "Gate IDs: 18\n\n## Helper jobs"), problem: /Gate IDs/ },
    { label: "a repeated required heading", text: contract + "\n## Required checks\n", problem: /Required checks/ },
    { label: "a missing helper heading", text: contract.replace("## Helper jobs", "## Other jobs"), problem: /Helper jobs/ },
    { label: "the wrong table header", text: contract.replace("| Check | Job id |", "| Title | Job id |"), problem: /header/ },
    { label: "a missing delimiter cell", text: contract.replace("| :--- | :---: | ---: | --- |", "| --- | --- | --- |"), problem: /delimiter/ },
    { label: "a missing outer pipe", text: contract.replace("| Typecheck |", "Typecheck |"), problem: /row/ },
    { label: "an unescaped description pipe", text: contract.replace("\\|\\|", "||"), problem: /column/ },
    { label: "an unquoted ID", text: contract.replace("`typecheck`", "typecheck"), problem: /job ID/ },
    { label: "an invalid ID", text: contract.replace("`typecheck`", "`2typecheck`"), problem: /job ID/ },
    { label: "a formatted required label", text: contract.replace("| Typecheck |", "| **Typecheck** |"), problem: /plain text/ },
    { label: "a duplicate required ID", text: contract.replace("`lint`", "`typecheck`"), problem: /duplicate job ID typecheck/ },
    { label: "a duplicate required label", text: contract.replace("| Code lint |", "| Typecheck |"), problem: /duplicate check name Typecheck/ },
    { label: "a duplicate helper ID", text: contract.replace("`mutation-shard`", "`mutation-plan`"), problem: /duplicate job ID mutation-plan/ },
    { label: "an ID repeated across both tables", text: contract.replace("`mutation-plan`", "`plants`"), problem: /duplicate job ID plants/ },
    { label: "a second inventory table in one section", text: contract.replace("## Historical notes", "| Another | Table |\n| --- | --- |\n\n## Historical notes"), problem: /table/ },
  ])("fails a malformed current inventory with $label", async ({ text, problem }) => {
    const files = world();
    files.set(contractPath, text);
    const { code, out } = await job(files);
    expect({ code, first: out[0]?.split(": plants: ")[1], total: out.length }).toEqual({
      code: 1, first: expect.stringMatching(/^invalid-ci-contract: /) as unknown, total: 2,
    });
    expect(out[0]).toMatch(problem);
  });

  it.each([
    { label: "a renamed static job", line: "    name: 'Types checked' # renamed", finding: 'ci-check-name: CI job typecheck is named "Types checked", expected "Typecheck"' },
    { label: "a nested step name", line: "    steps:\n      - name: Typecheck", finding: "ci-check-name: CI job typecheck has no direct name" },
    { label: "a duplicate name property", line: "    name: Typecheck\n    name: Typecheck", finding: "ci-check-name: CI job typecheck has multiple direct names" },
    { label: "a dynamic name", line: "    name: ${{ matrix.check }}", finding: "ci-check-name: CI job typecheck must have a static name" },
  ])("reports $label even when all required IDs agree", async ({ line, finding }) => {
    const files = world();
    files.set(workflowPath, workflow.replace("    name: Typecheck", line).replace("    name: Code lint", "    'name': \"Code lint\""));
    expect(await job(files)).toEqual({
      code: 1, out: [`${workflowPath}: plants: ${finding}`, "plants: 1 problem in 56 plants"],
    });
  });

  it("rejects a tab-indented table and a count hidden by a same-line comment", async () => {
    const files = world();
    files.set(contractPath, contract.replace(/^\|/gm, "\t|"));
    const tabbed = await job(files);
    expect(tabbed).toEqual({ code: 1, out: [`${contractPath}: plants: invalid-ci-contract: Required checks has no matching table header`, "plants: 1 problem in 56 plants"] });
    files.set(contractPath, contract.replace("Gate IDs: 18", "<!-- Gate IDs: 18 -->"));
    const hidden = await job(files);
    expect(hidden).toEqual({ code: 1, out: [`${contractPath}: plants: invalid-ci-contract: Gate IDs must appear once before the table as a canonical nonnegative decimal integer`, "plants: 1 problem in 56 plants"] });
  });

  it("rejects a continued plain name across a blank line", async () => {
    const files = world();
    files.set(workflowPath, workflow.replace("    name: Typecheck", "    name: Typecheck\n\n      continued"));
    const renamed = await job(files);
    expect(renamed).toEqual({ code: 1, out: [`${workflowPath}: plants: ci-check-name: CI job typecheck must have a static name`, "plants: 1 problem in 56 plants"] });
  });

  it("keeps a literal comment inside a code span and an escaped opener outside one", async () => {
    const files = world();
    files.set(contractPath, contract.replace("Describe the command | |", "`<!-- a literal opener` and \\<!-- escaped opener | |"));
    expect(await job(files)).toEqual({ code: 0, out: ["plants: 56 plants of 18 gates and the registry judged, every plant as expected"] });
  });

  it("keeps visible counts through inline comments and ignores both fenced example styles", async () => {
    const files = world();
    const fake = "## Required checks\nGate IDs: +2\n<!-- a literal example";
    files.set(contractPath, contract.replace("Gate IDs: 18", `~~~md\n${fake}\n~~~\n\n\`\`\`\n${fake}\n\`\`\`\n\nGate <!-- omitted -->IDs: 18`));
    expect(await job(files)).toEqual({ code: 0, out: ["plants: 56 plants of 18 gates and the registry judged, every plant as expected"] });
  });

  it("reports a declared helper absent from the workflow's job map", async () => {
    const files = world();
    files.set(workflowPath, workflow.replace(/^ {2}plants-plan:\n(?: {4}.*\n)*/m, ""));
    expect(await job(files)).toEqual({
      code: 1, out: [`${workflowPath}: plants: no-ci-helper: declared helper plants-plan has no CI job`, "plants: 1 problem in 56 plants"],
    });
  });

  it("uses declared Unit test helpers and identifies the omitted third helper", async () => {
    const files = world();
    const helpers = ["unit-tests-plan", "unit-tests-shard", "unit-tests-full"];
    const registry = (JSON.parse(registryText) as { id: string }[]).map((entry) =>
      entry.id === "unit-tests" ? { ...entry, helperJobs: helpers } : entry);
    files.set("gates/gates.json", JSON.stringify(registry));
    files.set(workflowPath, workflow.replace("\nenv:", `${helpers.map((id) => `  ${id}:\n    steps: []\n`).join("")}\nenv:`));
    files.set(contractPath, contract.replace("| `mutation-plan`", "| `unit-tests-plan` | Describe the command | |\n| `unit-tests-shard` | Describe the command | |\n| `mutation-plan`"));
    expect(await job(files)).toEqual({
      code: 1,
      out: [`${contractPath}: plants: contract-missing-helper: helper row for unit-tests-full is missing`, "plants: 1 problem in 56 plants"],
    });
  });
});

describe("registry fixture input selection", () => {
  const folder = "gates/plants/plants/pass-local-choice";
  const matching = "gates/plants/plants/pass-matching";
  const contents = { "gates.json": registryText, "ci.yml": workflow, "ci-checks.md": contract };
  const shared = [`${matching}/gates.json`, `${matching}/ci.yml`];

  it.each([
    { label: "only the contract is local", inputs: ["ci-checks.md"], borrow: true, cause: undefined },
    { label: "only the registry is missing", inputs: ["ci.yml", "ci-checks.md"], borrow: false, cause: "gates.json is missing" },
    { label: "only the workflow is missing", inputs: ["gates.json", "ci-checks.md"], borrow: false, cause: "ci.yml is missing" },
    { label: "all three inputs are missing", inputs: [], borrow: false, cause: "gates.json is missing" },
    { label: "all three inputs are local", inputs: ["gates.json", "ci.yml", "ci-checks.md"], borrow: false, cause: undefined },
  ] as const)("keeps executable input selection exact when $label", async ({ inputs, borrow, cause }) => {
    const files = world();
    files.set(`${folder}/plant.json`, pass);
    for (const input of inputs) files.set(`${folder}/${input}`, contents[input]);
    const reads: string[] = [];

    expect(await job(files, undefined, reads)).toEqual(cause === undefined
      ? { code: 0, out: ["plants: 57 plants of 18 gates and the registry judged, every plant as expected"] }
      : { code: 1, out: [`${folder}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ${cause})`, "plants: 1 problem in 57 plants"] });
    expect(reads.filter((path) => shared.includes(path))).toEqual(borrow ? [...shared, ...shared] : shared);
  });

  it("keeps an unreadable registry distinct from a missing one when a local contract exists", async () => {
    const files = world();
    files.set(`${folder}/plant.json`, pass);
    files.set(`${folder}/ci-checks.md`, contract);
    const unreadable = `${folder}/gates.json`;
    const reads: string[] = [];

    expect(await job(files, unreadable, reads)).toEqual({
      code: 1,
      out: [`${folder}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ${unreadable} cannot be read)`, "plants: 1 problem in 57 plants"],
    });
    expect(reads.filter((path) => shared.includes(path))).toEqual(shared);
  });
});

describe("ordinary Plants entry with real registry inputs", () => {
  const name = "plants/pass-local-override";
  const folder = `gates/plants/${name}`;
  const descriptor = `${folder}/plant.json`;
  const localContract = `${folder}/ci-checks.md`;
  const matching = "gates/plants/plants/pass-matching";
  const sharedContract = `${matching}/ci-checks.md`;

  it.each([
    { kind: "absent", failurePath: undefined },
    { kind: "a regular file", failurePath: undefined },
    { kind: "a readable symlink", failurePath: undefined },
    { kind: "a directory", failurePath: localContract },
    { kind: "a dangling symlink", failurePath: localContract },
    { kind: "absent with a file blocking the shared directory", failurePath: sharedContract },
  ] as const)("distinguishes a registry contract override that is $kind", async ({ kind, failurePath }) => {
    const root = mkdtempSync(join(tmpdir(), "ocelle-plants-input-"));
    try {
      const files = world();
      files.set(descriptor, pass);
      files.set(`${folder}/gates.json`, registryText);
      files.set(`${folder}/ci.yml`, workflow);
      if (kind === "a regular file" || kind === "a readable symlink") {
        files.set(sharedContract, "A different, invalid shared contract.\n");
      }
      if (kind === "absent with a file blocking the shared directory") {
        for (const path of files.keys()) if (path.startsWith(`${matching}/`)) files.delete(path);
        files.set(matching, "The shared fixture path is a regular file.\n");
      }
      for (const [path, content] of files) {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), content);
      }
      const override = join(root, localContract);
      if (kind === "a regular file") writeFileSync(override, contract);
      if (kind === "a readable symlink") symlinkSync(join(root, contractPath), override);
      if (kind === "a directory") mkdirSync(override);
      if (kind === "a dangling symlink") symlinkSync("absent-contract.md", override);
      const git = (...args: string[]): void => {
        execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, stdio: "ignore" });
      };
      git("init", "-q");
      git("add", "-A");
      git("commit", "-qm", "registry case");
      writeFileSync(join(root, descriptor), JSON.stringify({ expect: "pass", why: "Select only the local override" }));

      const stdout: string[] = [];
      const stderr: string[] = [];
      const io: Io = { cwd: root, env: process.env, out: (line) => stdout.push(line), err: (line) => stderr.push(line) };
      const code = await run(["--root", root, "--affected", "HEAD"], io);
      expect({ code, stdout, stderr: stderr.map((line) => line.replace(/^(note: plant time: .+): \d+\.\d s$/, "$1: <s> s")) }).toEqual({
        code: failurePath === undefined ? 0 : 1,
        stdout: failurePath === undefined
          ? ["plants: affected since HEAD: 1 of 57 plants judged, every plant as expected; not the Plants check"]
          : [`${folder}: plants: not-accepted: expected exit 0 with no finding, got exit 2 (plants: could not run: ${failurePath} cannot be read)`, "plants: 1 problem in 1 plant (affected since HEAD; not the Plants check)"],
        stderr: [`note: affected: ${name}, by ${descriptor}`, `note: plant time: ${name}: <s> s`],
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
