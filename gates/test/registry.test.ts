import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Finding } from "../lib/findings.ts";
import { affectedInCiFindings, checkRegistry, ciJobs, fr020, parseRegistry, plantHelperJobs, plantJob, shardInPlantCheckFindings, skipContainerFindings } from "../lib/registry.ts";
import type { Gate } from "../lib/registry.ts";

// The registry check of the plant job (research.md R-10, data-model.md § Gate): the gate ids of gates.json, the gate
// jobs of ci.yml (every job but the plant job and the registry's helper jobs) and the FR-020 list must be the same
// set; each id missing from one of them is one finding. Inputs: gates/test/fixtures/registry/.
const registryText = readFileSync(new URL("fixtures/registry/gates.json", import.meta.url), "utf8");
const workflow = readFileSync(new URL("fixtures/registry/ci.yml", import.meta.url), "utf8");
const ids = ["typecheck", "lint", "style-lint", "unit-tests", "test-lint", "mutation", "csp", "prefix", "config-copies", "pins", "signoff", "contrast", "brand-rules", "manifest", "storybook-build", "visual", "axe", "sandbox-paths", "pack-contents", "release-readiness", "release-workflow"];

function finding(path: string, rule: string, message: string): Finding {
  return { location: { path }, gate: "plants", rule, message };
}

describe("fr020 and plantJob", () => {
  // Replaced by 030 US2 (T024, FR-014): release-readiness joins the FR-020 list after pack-contents.
  // Replaced by 030 US3 (T037, FR-026): release-workflow joins it after release-readiness.
  it("lists the twenty-one gates of FR-020 (002 FR-020: contrast and brand-rules added; 005 FR-009: manifest; 006 FR-017: storybook-build, visual and axe; op 023: sandbox-paths; 030 FR-006: pack-contents, FR-014: release-readiness, FR-026: release-workflow), and names the plant job plants", () => {
    expect({ fr020, plantJob, last: fr020.slice(-3) }).toEqual({ fr020: ids, plantJob: "plants", last: ["pack-contents", "release-readiness", "release-workflow"] });
  });
});

describe("parseRegistry", () => {
  it("reads every entry of gates.json", () => {
    const registry = parseRegistry(registryText);
    expect(registry.map((gate) => gate.id)).toEqual(ids);
    expect(registry[5]).toEqual({
      id: "mutation",
      check: "Mutation testing",
      command: "pnpm run gate:mutation",
      plantCommand: "node gates/bin/mutation.ts --root {root}",
      plantForm: "mutation-repo",
      scope: "files",
      helperJobs: ["mutation-plan", "mutation-shard"],
    });
  });

  const entry = { id: "a", check: "A", command: "c", plantCommand: "p", plantForm: "repo-tree", scope: "s" };

  it.each([
    { text: "{", problem: /^gates\.json is not valid JSON/ },
    { text: "{}", problem: /^gates\.json is not a list of gates$/ },
    { text: "[1]", problem: /^gate 1 of gates\.json is not an object$/ },
    { text: JSON.stringify([{ ...entry, id: "" }]), problem: /^gate 1 of gates\.json: id must be a non-empty string$/ },
    { text: JSON.stringify([{ ...entry, check: 3 }]), problem: /^gate 1 of gates\.json: check must be a non-empty string$/ },
    { text: JSON.stringify([{ ...entry, command: undefined }]), problem: /^gate 1 of gates\.json: command must be a non-empty string$/ },
    { text: JSON.stringify([{ ...entry, plantCommand: "" }]), problem: /^gate 1 of gates\.json: plantCommand must be a non-empty string$/ },
    { text: JSON.stringify([{ ...entry, scope: null }]), problem: /^gate 1 of gates\.json: scope must be a non-empty string$/ },
    { text: JSON.stringify([{ ...entry, helperJobs: "x" }]), problem: /^gate 1 of gates\.json: helperJobs must be a list of job ids$/ },
    { text: JSON.stringify([{ ...entry, helperJobs: [""] }]), problem: /^gate 1 of gates\.json: helperJobs must be a list of job ids$/ },
    { text: JSON.stringify([entry, entry]), problem: /^gate 2 of gates\.json: id a is listed twice$/ },
  ])("rejects $text", ({ text, problem }) => {
    expect(() => parseRegistry(text)).toThrow(problem);
  });

  // Replaced by 030 (research.md R-17): the pack-tree form of the pack-contents gate is accepted, and named in the
  // error for a form that is none of the six (the case moved here from the table above).
  it("accepts each plant form, pack-tree among them, and names the six in the error for another", () => {
    const forms = ["repo-tree", "commit-repo", "mutation-repo", "tracked-tree", "pack-tree", "workspace"];
    const text = JSON.stringify(forms.map((plantForm, i) => ({ ...entry, id: String(i), plantForm })));
    expect(() => parseRegistry(text)).not.toThrow();
    expect(parseRegistry(text).map((gate) => gate.plantForm)).toEqual(forms);
    expect(() => parseRegistry(JSON.stringify([entry, { ...entry, id: "b", plantForm: "tree" }]))).toThrow(
      /^gate 2 of gates\.json: plantForm must be repo-tree, commit-repo, mutation-repo, tracked-tree, pack-tree or workspace$/,
    );
  });
});

describe("ciJobs", () => {
  it("lists the job ids of a workflow in order", () => {
    expect(ciJobs(workflow)).toEqual([...ids.slice(0, 5), "mutation-plan", "mutation-shard", ...ids.slice(5), "plants"]);
  });

  it("lists no job when the workflow has none", () => {
    const control = ciJobs("jobs:\n  only:\n    steps: []\n");
    expect([ciJobs("name: CI\non:\n  push:\n"), ciJobs("jobs: {}\n"), control]).toEqual([[], [], ["only"]]);
  });

  it("reads jobs indented by four spaces, and stops at the next top-level key", () => {
    expect(ciJobs("jobs:\n    a:\n        steps: []\n    'b':\n        steps: []\nenv:\n    c: 1\n")).toEqual(["a", "b"]);
  });
});

describe("checkRegistry", () => {
  const registry = parseRegistry(registryText);
  const jobs = ciJobs(workflow);
  const paths = { registryPath: "gates/gates.json", workflowPath: ".github/workflows/ci.yml" };

  it("finds nothing when the three sets match (and one finding when one job is gone)", () => {
    const control = checkRegistry({ registry, jobs: jobs.filter((job) => job !== "lint"), ...paths });
    expect([checkRegistry({ registry, jobs, ...paths }), control.length]).toEqual([[], 1]);
  });

  it("reports a gate without a registry entry", () => {
    const without = registry.filter((gate) => gate.id !== "csp");
    expect(checkRegistry({ registry: without, jobs, ...paths })).toEqual([
      finding("gates/gates.json", "no-registry-entry", "gate csp has no registry entry"),
    ]);
  });

  it("reports a gate without a CI job", () => {
    const without = jobs.filter((job) => job !== "signoff");
    expect(checkRegistry({ registry, jobs: without, ...paths })).toEqual([
      finding(".github/workflows/ci.yml", "no-ci-job", "gate signoff has no CI job"),
    ]);
  });

  it("reports a gate that is not in the FR-020 list, from the registry and from the workflow", () => {
    const extra: Gate = { ...registry[0], id: "extra" } as Gate;
    expect(checkRegistry({ registry: [...registry, extra], jobs: [...jobs, "extra", "other"], ...paths })).toEqual([
      finding("gates/lib/registry.ts", "not-fr-020", "gate extra is not an FR-020 gate"),
      finding("gates/gates.json", "no-registry-entry", "gate other has no registry entry"),
      finding("gates/lib/registry.ts", "not-fr-020", "gate other is not an FR-020 gate"),
    ]);
  });

  it("does not count the plant job or a helper job as a gate, but counts a helper job of no entry", () => {
    const withoutMutation = registry.filter((gate) => gate.id !== "mutation");
    expect(checkRegistry({ registry: withoutMutation, jobs, ...paths })).toEqual([
      finding("gates/gates.json", "no-registry-entry", "gate mutation has no registry entry"),
      finding("gates/gates.json", "no-registry-entry", "gate mutation-plan has no registry entry"),
      finding("gates/lib/registry.ts", "not-fr-020", "gate mutation-plan is not an FR-020 gate"),
      finding("gates/gates.json", "no-registry-entry", "gate mutation-shard has no registry entry"),
      finding("gates/lib/registry.ts", "not-fr-020", "gate mutation-shard is not an FR-020 gate"),
    ]);
  });

  // Plan decision 23 (operator decision 2026-11-11, "In phase 3 now"; contracts/gates.md § The registry).
  it("does not count the plant job's helper jobs plants-plan and plants-shard as gates", () => {
    expect(plantHelperJobs).toEqual(["plants-plan", "plants-shard"]);
    expect(checkRegistry({ registry, jobs: [...jobs, "plants-plan", "plants-shard"], ...paths })).toEqual([]);
  });

  // Replaced by 030 (T008, FR-006; US2 T024, FR-014; US3 T037, FR-026): the FR-020 list holds twenty-one gates with
  // pack-contents, release-readiness and release-workflow, so an empty registry and workflow miss each of them twice (it
  // was twenty, 40 findings).
  it("reports every gate when the registry and the workflow are empty, each of the twenty-one twice", () => {
    expect(checkRegistry({ registry: [], jobs: [], ...paths }).filter(({ message }) => message.startsWith("gate release-workflow "))).toHaveLength(2);
    expect(checkRegistry({ registry: [], jobs: [], ...paths })).toHaveLength(42);
  });
});

// The repository's own registry, workflow and FR-020 list (002 FR-020, FR-022; contracts/gates.md § Plants,
// "Registry"): the contrast and brand-rules gates, and 005's manifest gate (FR-009, research.md R-06), are registered
// with their checks and repo-tree plant commands, have CI jobs of the same shape as the other gate jobs, and the plant
// job's registry check finds the three sets equal.
describe("the repository's registry (002 FR-020)", () => {
  const real = parseRegistry(readFileSync(new URL("../gates.json", import.meta.url), "utf8"));
  const realWorkflow = readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8");

  it("registers contrast, brand-rules and manifest as repo-tree gates with the checks Contrast, Brand rules and Custom-elements manifest", () => {
    const pick = (id: string): Partial<Gate> | undefined => {
      const gate = real.find((g) => g.id === id);
      return gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm };
    };
    expect([pick("contrast"), pick("brand-rules"), pick("manifest")]).toEqual([
      { id: "contrast", check: "Contrast", command: "pnpm run gate:contrast", plantCommand: "node gates/bin/contrast.ts --root {root}", plantForm: "repo-tree" },
      { id: "brand-rules", check: "Brand rules", command: "pnpm run gate:brand-rules", plantCommand: "node gates/bin/brand-rules.ts --root {root}", plantForm: "repo-tree" },
      { id: "manifest", check: "Custom-elements manifest", command: "pnpm run gate:manifest", plantCommand: "node gates/bin/manifest.ts --root {root}", plantForm: "repo-tree" },
    ]);
  });

  // Replaced by 030 US2 (T024): twenty gates with release-readiness; the ids are asserted with the registry check.
  // Replaced by 030 US3 (T037): twenty-one gates with release-workflow.
  it("matches the workflow's gate jobs and the FR-020 list, twenty-one gates (030: pack-contents, release-readiness, release-workflow)", () => {
    const findings = checkRegistry({ registry: real, registryPath: "gates/gates.json", jobs: ciJobs(realWorkflow), workflowPath: ".github/workflows/ci.yml" });
    expect({ findings, ids: real.map(({ id }) => id) }).toEqual({ findings: [], ids });
  });

  // 006 FR-017 (contracts/gates.md § `storybook-build`): the Storybook build gate is a repo-tree gate with the check
  // "Storybook build", its plant command running the gate on the plant root.
  it("registers storybook-build as a repo-tree gate with the check Storybook build", () => {
    const gate = real.find((g) => g.id === "storybook-build");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "storybook-build",
      check: "Storybook build",
      command: "pnpm run gate:storybook-build",
      plantCommand: "node gates/bin/storybook-build.ts --root {root}",
      plantForm: "repo-tree",
    });
  });

  // 006 FR-017 (contracts/gates.md § `visual`): the visual gate is a repo-tree gate with the check "Visual regression",
  // run in CI under both engines; its plant command passes the plant's engine (research.md R-06).
  it("registers visual as a repo-tree gate with the check Visual regression, its plant command taking {engine}", () => {
    const gate = real.find((g) => g.id === "visual");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "visual",
      check: "Visual regression",
      command: "pnpm run gate:visual -- --engine both --remove-docker-image",
      plantCommand: "node gates/bin/visual.ts --root {root} --engine {engine}",
      plantForm: "repo-tree",
    });
  });

  // 006 FR-017 and US3 scenario 7 (contracts/gates.md § `axe`): the accessibility gate is a repo-tree gate with the
  // check "Accessibility", its plant command running the gate on the plant root.
  it("registers axe as a repo-tree gate with the check Accessibility", () => {
    const gate = real.find((g) => g.id === "axe");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "axe",
      check: "Accessibility",
      command: "pnpm run gate:axe",
      plantCommand: "node gates/bin/axe.ts --root {root}",
      plantForm: "repo-tree",
    });
  });

  // Op 023 (#60, plan.md *Files to change*): the sandbox-paths gate is a tracked-tree gate with the check "Sandbox
  // paths", its plant command running the gate on the plant's git checkout.
  it("registers sandbox-paths as a tracked-tree gate with the check Sandbox paths", () => {
    const gate = real.find((g) => g.id === "sandbox-paths");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "sandbox-paths",
      check: "Sandbox paths",
      command: "pnpm run gate:sandbox-paths",
      plantCommand: "node gates/bin/sandbox-paths.ts --root {root}",
      plantForm: "tracked-tree",
    });
  });

  // 030 T008 (FR-006; contracts/pack-contents-gate.md; research.md R-17): the pack-contents gate is a pack-tree gate with
  // the check "Pack contents"; its plant command runs the gate on the plant's root and the tarballs the builder made.
  it("registers pack-contents as a pack-tree gate with the check Pack contents, its plant command reading {root}/tarballs", () => {
    const gate = real.find((g) => g.id === "pack-contents");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "pack-contents",
      check: "Pack contents",
      command: "pnpm run gate:pack-contents",
      plantCommand: "node gates/bin/pack-contents.ts --root {root} --tarballs {root}/tarballs",
      plantForm: "pack-tree",
    });
  });

  // 030 US2 (T024, FR-014; contracts/release-readiness-gate.md; research.md R-17): the release-readiness gate is a
  // commit-repo gate with the check "Release readiness"; its plant command runs the gate on the plant's repository,
  // whose history the builder made. Its CI job checks out the whole history (gates/test/ci-workflow.test.ts).
  it("registers release-readiness as a commit-repo gate with the check Release readiness, its plant command reading {root}", () => {
    const gate = real.find((g) => g.id === "release-readiness");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "release-readiness",
      check: "Release readiness",
      command: "pnpm run gate:release-readiness",
      plantCommand: "node gates/bin/release-readiness.ts --root {root}",
      plantForm: "commit-repo",
    });
  });

  // 030 US3 (T037, FR-026; contracts/release-workflow.md; research.md R-13): the release-workflow gate is a repo-tree
  // gate with the check "Release workflow"; its plants lay changed workflow files over the configuration set, which holds
  // .github/workflows and .github/actions (research.md R-17).
  it("registers release-workflow as a repo-tree gate with the check Release workflow, its plant command reading {root}", () => {
    const gate = real.find((g) => g.id === "release-workflow");
    expect(gate === undefined ? undefined : { id: gate.id, check: gate.check, command: gate.command, plantCommand: gate.plantCommand, plantForm: gate.plantForm }).toEqual({
      id: "release-workflow",
      check: "Release workflow",
      command: "pnpm run gate:release-workflow",
      plantCommand: "node gates/bin/release-workflow.ts --root {root}",
      plantForm: "repo-tree",
    });
  });

  it("gives each new gate a CI job named after its check that runs its command, like the other gate jobs", () => {
    const job = (id: string): string[] => {
      const lines = realWorkflow.split("\n");
      const start = lines.indexOf(`  ${id}:`);
      const end = lines.findIndex((line, index) => index > start && /^ {2}[\w-]+:/.test(line));
      return lines.slice(start, end);
    };
    const shape = (id: string, name: string, command: string): string[] => [
      `  ${id}:`,
      `    name: ${name}`,
      "    runs-on: ubuntu-24.04",
      "    steps:",
      "      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1",
      "        with:",
      "          persist-credentials: false",
      "      - uses: ./.github/actions/setup",
      `      - run: ${command}`,
    ];
    expect(job("config-copies")).toEqual(shape("config-copies", "Story config copies", "pnpm run gate:config-copies"));
    expect(job("contrast")).toEqual(shape("contrast", "Contrast", "pnpm run gate:contrast"));
    expect(job("brand-rules")).toEqual(shape("brand-rules", "Brand rules", "pnpm run gate:brand-rules"));
    expect(job("manifest")).toEqual(shape("manifest", "Custom-elements manifest", "pnpm run gate:manifest"));
    expect(job("storybook-build")).toEqual(shape("storybook-build", "Storybook build", "pnpm run gate:storybook-build"));
    expect(job("axe")).toEqual(shape("axe", "Accessibility", "pnpm run gate:axe"));
    expect(job("sandbox-paths")).toEqual(shape("sandbox-paths", "Sandbox paths", "pnpm run gate:sandbox-paths"));
    expect(job("pack-contents")).toEqual(shape("pack-contents", "Pack contents", "pnpm run gate:pack-contents"));
    // 030 US3 (T037): the release-workflow job has the same shape.
    expect(job("release-workflow")).toEqual(shape("release-workflow", "Release workflow", "pnpm run gate:release-workflow"));
  });
});

// 006 FR-018 and research.md R-07: the plant job's `--skip-container` runs a partial job without the visual plants, so
// the registry check fails when the Plants job of ci.yml passes it; any other job may.
describe("skipContainerFindings (006 FR-018)", () => {
  const plantsJob = (run: string): string => `jobs:\n  lint:\n    steps:\n      - run: pnpm run gate:lint\n  plants:\n    name: Plants\n    steps:\n      - uses: ./.github/actions/setup\n${run}\n  after:\n    steps:\n      - run: echo done\n`;
  const found = (path: string): Finding => ({
    location: { path },
    gate: "plants",
    rule: "skip-container-in-ci",
    message: "the plants job passes --skip-container, so CI would not run the visual plants",
  });

  it("finds --skip-container in any step of the plants job, a block or a later line included", () => {
    expect(skipContainerFindings(plantsJob("      - run: pnpm run gate:plants -- --skip-container"), "ci.yml")).toEqual([found("ci.yml")]);
    expect(skipContainerFindings(plantsJob("      - env:\n          X: 1\n        run: |\n          echo start\n          pnpm run gate:plants -- --skip-container"), ".github/workflows/ci.yml")).toEqual([
      found(".github/workflows/ci.yml"),
    ]);
  });

  it("reads the plants job by its key at the job indent, quoted or not, wherever it stands", () => {
    const deeper = "jobs:\n  lint:\n    plants:\n      - run: pnpm run gate:plants -- --skip-container\n  plants:\n    steps:\n      - run: pnpm run gate:plants\n";
    expect(skipContainerFindings(deeper, "ci.yml")).toEqual([]);
    expect(skipContainerFindings("jobs:\n  'plants':\n    steps:\n      - run: pnpm run gate:plants -- --skip-container\n", "ci.yml")).toEqual([found("ci.yml")]);
    expect(skipContainerFindings("jobs:\n  plants:\n    steps:\n      - run: pnpm run gate:plants -- --skip-container\nenv:\n  X: --skip-container\n", "ci.yml")).toEqual([found("ci.yml")]);
    expect(skipContainerFindings("jobs:\n  plants:\n    steps:\n      - run: pnpm run gate:plants\nenv:\n  X: --skip-container\n", "ci.yml")).toEqual([]);
    expect(skipContainerFindings("xxplants:\n    run: pnpm run gate:plants -- --skip-container\njobs:\n  xplants:\n    steps:\n      - run: pnpm run gate:plants -- --skip-container\n", "ci.yml")).toEqual([]);
    expect(skipContainerFindings("    run: pnpm run gate:plants -- --skip-container\njobs:\n  plants:\n    steps: []\n", "ci.yml")).toEqual([]);
  });

  it("finds nothing in a plants job without it, or when only another job passes it", () => {
    expect(skipContainerFindings(plantsJob("      - run: pnpm run gate:plants"), "ci.yml")).toEqual([]);
    expect(skipContainerFindings(plantsJob("      - run: pnpm run gate:plants").replace("echo done", "pnpm run gate:plants -- --skip-container"), "ci.yml")).toEqual([]);
    expect(skipContainerFindings(readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8"), ".github/workflows/ci.yml")).toEqual([]);
  });
});

// Plan decision 23 (operator decision 2026-11-11, "In phase 3 now"; contracts/gates.md § The registry; research.md
// R-07): with the plant job split, --skip-container is refused in any of the three plant jobs, and the Plants check
// (the plants job) may not judge one shard (--shard) or none (--plan).
describe("the split plant jobs (plan decision 23)", () => {
  const split = (plan: string, shard: string, verdict: string): string =>
    "jobs:\n  lint:\n    steps:\n      - run: pnpm run gate:lint\n" +
    `  plants-plan:\n    name: Plants plan\n    steps:\n${plan}\n` +
    `  plants-shard:\n    name: Plants shard\n    steps:\n${shard}\n` +
    `  plants:\n    name: Plants\n    steps:\n${verdict}\n` +
    "  after:\n    steps:\n      - run: pnpm run gate:plants -- --shard 1 --plan --skip-container\n";
  const plan = "      - run: pnpm --silent run gate:plants -- --plan";
  const shard = '      - run: pnpm run gate:plants -- --shard "$SHARD"';
  const verdict = "      - run: pnpm run gate:plants -- --verdict storybook/.visual/plant-shards";
  const skip = (job: string): Finding => ({
    location: { path: "ci.yml" },
    gate: "plants",
    rule: "skip-container-in-ci",
    message: `the ${job} job passes --skip-container, so CI would not run the visual plants`,
  });
  const partial: Finding = {
    location: { path: "ci.yml" },
    gate: "plants",
    rule: "shard-in-plant-check",
    message: "the plants job passes --shard or --plan, so the Plants check would judge one shard or none",
  };

  it("finds --skip-container in a step of plants-shard and of plants-plan", () => {
    expect(skipContainerFindings(split(plan, `${shard} --skip-container`, verdict), "ci.yml")).toEqual([skip("plants-shard")]);
    expect(skipContainerFindings(split(`${plan} --skip-container`, shard, verdict), "ci.yml")).toEqual([skip("plants-plan")]);
    expect(skipContainerFindings(split(`${plan} --skip-container`, shard, `${verdict} --skip-container`), "ci.yml")).toEqual([skip("plants-plan"), skip("plants")]);
    expect(skipContainerFindings(split(plan, shard, verdict), "ci.yml")).toEqual([]);
    expect(skipContainerFindings("jobs:\n  x plants:\n    steps:\n      - run: pnpm run gate:plants -- --skip-container\n", "ci.yml")).toEqual([]);
  });

  it("finds --shard or --plan in a step of the plants job, and none for --shard in plants-shard or --plant", () => {
    expect(shardInPlantCheckFindings(split(plan, shard, "      - run: pnpm run gate:plants -- --shard 1"), "ci.yml")).toEqual([partial]);
    expect(shardInPlantCheckFindings(split(plan, shard, "      - run: |\n          pnpm run gate:plants -- --plan"), "ci.yml")).toEqual([partial]);
    expect(shardInPlantCheckFindings(split(plan, shard, verdict), "ci.yml")).toEqual([]);
    expect(shardInPlantCheckFindings(split(plan, shard, `${verdict}\n      - run: pnpm run visual:update -- --plant visual/pass-x`), "ci.yml")).toEqual([]);
    expect(shardInPlantCheckFindings(readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8"), ".github/workflows/ci.yml")).toEqual([]);
  });
});

// Op 016 (spec.md OR-004, scenario 9; plan.md *Registry rule*): --affected judges only the plants a diff selects, so
// none of the three plant jobs may pass it, and the required Plants check always judges every plant.
describe("affectedInCiFindings (op 016)", () => {
  const split = (plan: string, shard: string, verdict: string): string =>
    "jobs:\n  lint:\n    steps:\n      - run: pnpm run gate:lint\n" +
    `  plants-plan:\n    name: Plants plan\n    steps:\n${plan}\n` +
    `  plants-shard:\n    name: Plants shard\n    steps:\n${shard}\n` +
    `  plants:\n    name: Plants\n    steps:\n${verdict}\n`;
  const plan = "      - run: pnpm --silent run gate:plants -- --plan";
  const shard = '      - run: pnpm run gate:plants -- --shard "$SHARD"';
  const verdict = "      - run: pnpm run gate:plants -- --verdict storybook/.visual/plant-shards";
  const affected = (job: string, path = "ci.yml"): Finding => ({
    location: { path },
    gate: "plants",
    rule: "affected-in-ci",
    message: `the ${job} job passes --affected, so CI would judge only the plants a diff selects`,
  });

  it("gives one finding per plant job that passes --affected, in the order plants-plan, plants-shard, plants", () => {
    expect(affectedInCiFindings(split(`${plan} --affected HEAD~1`, `${shard} --affected HEAD~1`, `${verdict} --affected HEAD~1`), ".github/workflows/ci.yml")).toEqual([
      affected("plants-plan", ".github/workflows/ci.yml"),
      affected("plants-shard", ".github/workflows/ci.yml"),
      affected("plants", ".github/workflows/ci.yml"),
    ]);
    expect(affectedInCiFindings(split(plan, shard, "      - run: |\n          pnpm run gate:plants -- --affected \"$BASE\""), "ci.yml")).toEqual([affected("plants")]);
    expect(affectedInCiFindings(split(plan, `${shard} --affected main`, verdict), "ci.yml")).toEqual([affected("plants-shard")]);
  });

  it("finds nothing in a workflow without it, the repository's own included", () => {
    expect(affectedInCiFindings(split(plan, shard, verdict), "ci.yml")).toEqual([]);
    expect(affectedInCiFindings(readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8"), ".github/workflows/ci.yml")).toEqual([]);
  });

  it("finds nothing for --affected in a job that is not a plant job", () => {
    const other = split(plan, shard, verdict).replace("pnpm run gate:lint", "pnpm run gate:plants -- --affected HEAD~1") + "  after:\n    steps:\n      - run: pnpm run gate:plants -- --affected HEAD~1\n";
    expect(affectedInCiFindings(other, "ci.yml")).toEqual([]);
  });
});
