// The release-workflow gate's rules (030 FR-026; research.md R-13; contracts/release-workflow.md § release-workflow gate):
// on the texts of .github/workflows/release.yml, release-dry-run.yml, ci.yml and .github/actions/release-prepare/
// action.yml (and the other workflows, for the callers of ci.yml's release input), read with the `yaml` package, one
// finding per broken rule, `<file>:<line>: release-workflow: <rule>: <message>`; exit 2 (`file-missing`) when one of the
// four files is missing or does not parse as a YAML mapping. Pure, tested in process (gates/test/release-workflow.test.ts).
import { isMap, isScalar, isSeq, LineCounter, parseDocument } from "yaml";
import type { Node } from "yaml";
import { byCodeUnit, plural } from "./findings.ts";
import type { Finding, GateResult } from "./findings.ts";

export const releasePath = ".github/workflows/release.yml";
export const dryRunPath = ".github/workflows/release-dry-run.yml";
export const ciPath = ".github/workflows/ci.yml";
export const actionPath = ".github/actions/release-prepare/action.yml";

/** The rules, in the contract's order (`file-missing` is exit 2, not a rule). */
export const workflowRules: readonly string[] = [
  "trigger",
  "workflow-permissions",
  "id-token-outside-publish",
  "publish-not-in-environment",
  "publish-extra-write",
  "dry-run-can-publish",
  "unpinned-action",
  "persisted-credentials",
  "secret-read",
  "token-env",
  "destructive-npm",
  "gates-inputs",
  "prepare-needs-gates",
  "publish-needs-prepare",
  "install-check-needs-publish",
  "publish-builds",
  "publish-order",
  "publish-verifies-checksums",
  "publish-node-pin",
  "node-pin",
  "digest-after-pack",
  "rehearse-in-prepare",
  "dry-run-via-release-step",
  "dry-run-graph",
  "dry-run-verdict",
  "dry-run-concurrency",
  "signoff-skip-scope",
  "release-input-caller",
];

/** The texts the gate reads; undefined: the file is missing. `others`: every other workflow of .github/workflows/. */
export interface WorkflowTexts {
  readonly release?: string | undefined;
  readonly dryRun?: string | undefined;
  readonly ci?: string | undefined;
  readonly action?: string | undefined;
  readonly others?: readonly { readonly path: string; readonly text: string }[];
}

const gate = "release-workflow";
type Key = string | number;
type Path = readonly Key[];
type Json = Record<string, unknown>;

/** One parsed file: its path, its value and the line of any key or item in it. */
interface Source {
  readonly path: string;
  readonly value: Json;
  readonly line: (path: Path) => number;
}

/** A plain object, or undefined. */
function object(value: unknown): Json | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : undefined;
}

/** A string, or undefined. */
function text(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** A list of strings from a string or a list (a job's `needs`). */
function names(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** Parses one file: the source, or the cause it cannot be read. */
function parse(path: string, content: string | undefined): Source | string {
  if (content === undefined) return `${path}: file-missing: the file is missing`;
  const counter = new LineCounter();
  const doc = parseDocument(content, { lineCounter: counter, uniqueKeys: true });
  const [error] = doc.errors;
  // A split gives at least one item.
  if (error !== undefined) return `${path}: file-missing: the file does not parse as YAML (${(error.message.split("\n") as [string, ...string[]])[0]})`;
  const value = object(doc.toJS());
  if (value === undefined) return `${path}: file-missing: the file is not a YAML mapping`;
  const lineAt = (node: Node | null | undefined): number | undefined => (node?.range === undefined || node.range === null ? undefined : counter.linePos(node.range[0]).line);
  // The line of the deepest key or item of the path that the file has: a path the file holds only in part gives the
  // line of its last key the file has, so a rule names the key it wants and needs no fallback of its own.
  const line = (keys: Path): number => {
    let node: unknown = doc.contents;
    let at = lineAt(doc.contents) ?? 1;
    for (const key of keys) {
      if (isMap(node)) {
        const pair = node.items.find((item) => isScalar(item.key) && item.key.value === key);
        if (pair === undefined) return at;
        at = lineAt(pair.key as Node) ?? at;
        node = pair.value;
      } else if (isSeq(node) && typeof key === "number") {
        // A missing item has no line, so the line stays as it is, and the undefined node ends the path at the next key.
        const item: unknown = node.items[key];
        at = lineAt(item as Node | undefined) ?? at;
        node = item;
      } else {
        // A scalar, an undefined node, or a list read by a name ends the path. The last is not the same as going on
        // with the next key: the dry-run-graph path jobs.<id>.steps.<n> of a job written as a list reads that list
        // by "steps", and must name the job's line, not the line of the list's item n.
        return at;
      }
    }
    return at;
  };
  return { path, value, line };
}

/** One job of a workflow, with its steps. */
interface Job {
  readonly id: string;
  readonly value: Json;
  readonly steps: readonly Json[];
}

function jobs(source: Source): Job[] {
  const all = object(source.value.jobs) ?? {};
  return Object.entries(all).map(([id, value]) => {
    const job = object(value) ?? {};
    return { id, value: job, steps: (Array.isArray(job.steps) ? job.steps : []).map((step) => object(step) ?? {}) };
  });
}

function job(source: Source, id: string): Job | undefined {
  return jobs(source).find((item) => item.id === id);
}

/** The steps of the composite action. */
function actionSteps(source: Source): Json[] {
  const runs = object(source.value.runs) ?? {};
  // Stryker disable next-line ArrayDeclaration: equivalent, a placeholder step in place of none is no object, so it reads as an empty step, which no rule of the action matches
  return (Array.isArray(runs.steps) ? runs.steps : []).map((step) => object(step) ?? {});
}

/** Every step of a source with the path to it: a workflow's job steps, or the action's steps. */
function allSteps(source: Source): { readonly path: Path; readonly step: Json; readonly job?: string }[] {
  if (source.path === actionPath) return actionSteps(source).map((step, index) => ({ path: ["runs", "steps", index], step }));
  return jobs(source).flatMap((item) => item.steps.map((step, index) => ({ path: ["jobs", item.id, "steps", index], step, job: item.id })));
}

/** Every string value of a source, with its path (map keys and list indices). */
function strings(value: unknown, path: Path = []): { readonly path: Path; readonly value: string }[] {
  if (typeof value === "string") return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((item, index) => strings(item, [...path, index]));
  const map = object(value);
  return map === undefined ? [] : Object.entries(map).flatMap(([key, item]) => strings(item, [...path, key]));
}

/** Every map key of a source, with its path. */
function keys(value: unknown, path: Path = []): Path[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => keys(item, [...path, index]));
  const map = object(value);
  return map === undefined ? [] : Object.entries(map).flatMap(([key, item]) => [[...path, key], ...keys(item, [...path, key])]);
}

/** The environment name of a job (`environment: x` or `environment: { name: x }`), if any. */
function environment(value: Json): string | undefined {
  return text(value.environment) ?? text(object(value.environment)?.name);
}

/** A step's `run` script, or "" for a step that runs none. */
function runText(step: Json): string {
  // Stryker disable next-line StringLiteral: equivalent, every caller only tests the text for a command, an action or a word (npm publish, release-step, node, pnpm, success, gate:signoff), which a missing run matches with no text
  return text(step.run) ?? "";
}

/** A step's or job's `uses`, or "" for one that uses none (for callers that only test it for an action's name). */
function usesText(step: Json): string {
  // Stryker disable next-line StringLiteral: equivalent, every caller only tests the name for a prefix or a path (actions/checkout@, actions/setup-node@, ci.yml), which a missing uses matches with no text
  return text(step.uses) ?? "";
}

function equal(a: unknown, b: unknown): boolean {
  return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
}

/** A value with its maps' keys sorted, for comparison. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  const map = object(value);
  if (map === undefined) return value;
  return Object.fromEntries(Object.keys(map).sort(byCodeUnit).map((key) => [key, sorted(map[key])]));
}

const setupAction = "./.github/actions/setup";
const prepareAction = "./.github/actions/release-prepare";
const ciWorkflow = "./.github/workflows/ci.yml";

// The command and reference patterns are functions, not module constants: a constant's mutants are static and run every
// test file (spec 001 research.md R-08; phase 3 review round 4, T085: the shard of these lines took 667 s), these only
// the tests that call them. None has the g or y flag, so a new RegExp per call matches as the constant did.
function remote(): RegExp {
  return /^[\w.-]+\/[\w.-]+(?:\/[^@\s]+)?@[0-9a-f]{40}$/;
}
function runsNode(): RegExp {
  return /(?:^|[\s;&|(`])(?:node|pnpm|npx)\s/m;
}
function npmPublish(): RegExp {
  return /\bnpm\s+publish\b/;
}
function publishStep(): RegExp {
  return /release-step\.ts\s+publish\b/;
}
function checkTagStep(): RegExp {
  return /release-step\.ts\s+check-tag\b/;
}

/** The rules, on the four parsed files and the other workflows. */
function check(release: Source, dryRun: Source, ci: Source, action: Source, others: readonly Source[]): Finding[] {
  const findings: Finding[] = [];
  const add = (source: Source, path: Path, rule: string, message: string): void => {
    findings.push({ location: { path: source.path, line: source.line(path) }, gate, rule, message });
  };
  const workflows = [release, dryRun, ci];
  const all = [release, dryRun, ci, action];
  const publishJob = job(release, "publish");

  // trigger: release.yml only on pushed v* tags; the dry run only on pull requests.
  if (!equal(release.value.on, { push: { tags: ["v*"] } })) add(release, ["on"], "trigger", "release.yml must run only on push of tags v* (on: push: tags: [\"v*\"], nothing else)");
  const dryOn = dryRun.value.on;
  if (!(dryOn === "pull_request" || equal(Object.keys(object(dryOn) ?? {}), ["pull_request"]))) {
    add(dryRun, ["on"], "trigger", "release-dry-run.yml must run only on pull_request");
  }

  // workflow-permissions: exactly contents: read at the workflow level.
  for (const source of [release, dryRun]) {
    if (!equal(source.value.permissions, { contents: "read" })) add(source, ["permissions"], "workflow-permissions", "the workflow-level permissions must be exactly contents: read");
  }

  // id-token-outside-publish: id-token only on the job bound to npm-publish.
  for (const source of [release, ci]) {
    if (object(source.value.permissions)?.["id-token"] !== undefined) add(source, ["permissions", "id-token"], "id-token-outside-publish", "id-token is granted at the workflow level; only the publish job bound to the npm-publish environment may have it");
    for (const item of jobs(source)) {
      const permissions = item.value.permissions;
      const grants = permissions === "write-all" || (object(permissions)?.["id-token"] !== undefined && object(permissions)?.["id-token"] !== "none");
      if (grants && (source !== release || environment(item.value) !== "npm-publish")) {
        add(source, ["jobs", item.id, "permissions", "id-token"], "id-token-outside-publish", `job ${item.id} is granted id-token, but only the publish job bound to the npm-publish environment may be`);
      }
    }
  }

  // publish-not-in-environment, publish-extra-write.
  if (publishJob === undefined) {
    add(release, ["jobs"], "publish-not-in-environment", "release.yml has no publish job bound to the npm-publish environment");
  } else {
    if (environment(publishJob.value) !== "npm-publish") add(release, ["jobs", "publish", "environment"], "publish-not-in-environment", "the publish job must run in the environment npm-publish, whose approval gates the publish");
    const permissions = object(publishJob.value.permissions);
    const allowed: Json = { contents: "read", "id-token": "write" };
    if (permissions === undefined) {
      add(release, ["jobs", "publish", "permissions"], "publish-extra-write", "the publish job's permissions must be exactly contents: read and id-token: write");
    } else {
      for (const [key, value] of Object.entries(permissions)) {
        if (allowed[key] !== value) add(release, ["jobs", "publish", "permissions", key], "publish-extra-write", `the publish job may hold only contents: read and id-token: write, not ${key}: ${String(value)}`);
      }
      for (const key of Object.keys(allowed).filter((name) => permissions[name] === undefined)) {
        add(release, ["jobs", "publish", "permissions"], "publish-extra-write", `the publish job's permissions lack ${key}: ${String(allowed[key])}`);
      }
    }
  }

  // dry-run-can-publish: no id-token, no environment, no npm publish in the dry run.
  for (const path of keys(dryRun.value).filter((item) => item.at(-1) === "id-token" && item.includes("permissions"))) {
    add(dryRun, path, "dry-run-can-publish", "the dry run may not be granted id-token");
  }
  for (const item of jobs(dryRun)) {
    if (item.value.permissions === "write-all") add(dryRun, ["jobs", item.id, "permissions"], "dry-run-can-publish", `job ${item.id} of the dry run is granted write-all`);
    if (item.value.environment !== undefined) add(dryRun, ["jobs", item.id, "environment"], "dry-run-can-publish", `job ${item.id} of the dry run is bound to an environment`);
  }
  for (const { path, step } of allSteps(dryRun)) {
    if (npmPublish().test(runText(step))) add(dryRun, [...path, "run"], "dry-run-can-publish", "the dry run runs npm publish; its publish dry run is release-step dry-run in the release-prepare action");
  }

  // unpinned-action, persisted-credentials.
  for (const source of all) {
    const uses = [
      ...allSteps(source).map(({ path, step }) => ({ path: [...path, "uses"], step })),
      ...jobs(source).map((item) => ({ path: ["jobs", item.id, "uses"] as Path, step: item.value })),
    ];
    for (const { path, step } of uses) {
      const name = text(step.uses);
      if (name === undefined) continue;
      if (!name.startsWith("./") && !remote().test(name)) add(source, path, "unpinned-action", `${name} is not pinned by a full commit SHA`);
      if (name.startsWith("actions/checkout@")) {
        const persist = object(step.with)?.["persist-credentials"];
        if (persist !== false && persist !== "false") add(source, path, "persisted-credentials", "actions/checkout must set persist-credentials: false");
      }
    }
  }

  // secret-read, token-env, destructive-npm.
  for (const source of all) {
    for (const { path, value } of strings(source.value)) {
      for (const match of value.matchAll(/\bsecrets\s*(?:\.\s*([\w-]+)|\[)/g)) {
        if (match[1] !== "GITHUB_TOKEN") add(source, path, "secret-read", `reads secrets.${match[1] ?? "[...]"}; no secret but GITHUB_TOKEN may be read`);
      }
      if (/\b(?:NODE_AUTH_TOKEN|NPM_TOKEN)\s*=/.test(value)) add(source, path, "token-env", "sets NODE_AUTH_TOKEN or NPM_TOKEN; publishing uses trusted publishing, with no token");
      if (/\bnpm\s+(?:unpublish|deprecate|dist-tags?)\b/.test(value)) add(source, path, "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may");
    }
    for (const path of keys(source.value)) {
      const key = path.at(-1);
      if (key === "NODE_AUTH_TOKEN" || key === "NPM_TOKEN") add(source, path, "token-env", `sets ${key}; publishing uses trusted publishing, with no token`);
      if (key === "secrets" && path.length === 3 && path[0] === "jobs") add(source, path, "secret-read", "passes secrets to a called workflow; no secret may be read");
    }
  }

  // gates-inputs.
  for (const source of [release, dryRun]) {
    const gates = job(source, "gates");
    if (gates === undefined) {
      add(source, ["jobs"], "gates-inputs", "there is no gates job calling ci.yml");
      continue;
    }
    if (gates.value.uses !== ciWorkflow) add(source, ["jobs", "gates", "uses"], "gates-inputs", `the gates job must call ${ciWorkflow}`);
    if (!equal(names(gates.value.needs), ["release-base"])) add(source, ["jobs", "gates", "needs"], "gates-inputs", "the gates job must need release-base");
    const base = object(gates.value.with)?.base;
    if (source === release && base !== "${{ needs.release-base.outputs.base }}") add(source, ["jobs", "gates", "with", "base"], "gates-inputs", "release.yml's gates job must pass base: ${{ needs.release-base.outputs.base }}");
    if (source === dryRun && base !== undefined) add(source, ["jobs", "gates", "with", "base"], "gates-inputs", "the dry run's gates job may not pass a base: mutation runs on the pull request's own range");
  }

  // prepare-needs-gates, publish-needs-prepare, install-check-needs-publish.
  const needs = (source: Source, id: string, need: string, rule: string): void => {
    const item = job(source, id);
    if (item === undefined) add(source, ["jobs"], rule, `there is no ${id} job`);
    else if (!names(item.value.needs).includes(need)) add(source, ["jobs", id, "needs"], rule, `the ${id} job must need ${need}`);
  };
  needs(release, "prepare", "gates", "prepare-needs-gates");
  needs(dryRun, "prepare", "gates", "prepare-needs-gates");
  needs(release, "publish", "prepare", "publish-needs-prepare");
  needs(release, "install-check", "publish", "install-check-needs-publish");

  // publish-builds, publish-order, publish-verifies-checksums, publish-node-pin.
  for (const item of jobs(release)) {
    item.steps.forEach((step, index) => {
      const run = runText(step);
      if (npmPublish().test(run)) add(release, ["jobs", item.id, "steps", index, "run"], "publish-order", "runs npm publish; the only publishing step is release-step publish, whose order is fixed");
      if (item.id !== "publish" && publishStep().test(run)) add(release, ["jobs", item.id, "steps", index, "run"], "publish-order", "runs release-step publish outside the publish job");
    });
  }
  if (publishJob !== undefined) {
    const steps = publishJob.steps;
    steps.forEach((step, index) => {
      const uses = text(step.uses) ?? "";
      const run = runText(step);
      const builds = uses === setupAction || uses === prepareAction || uses.startsWith("pnpm/") || /\b(?:pnpm|npx|yarn|build|pack)\b|\bnpm\s+(?:ci|install|i|run|run-script|rebuild|exec)\b/.test(run);
      if (builds) add(release, ["jobs", "publish", "steps", index, uses === "" ? "run" : "uses"], "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified");
    });
    const publishing = steps.map((step, index) => ({ step, index })).filter(({ step }) => publishStep().test(runText(step)));
    if (publishing.length !== 1) add(release, ["jobs", "publish", "steps"], "publish-order", `the publish job must have exactly one release-step publish step, not ${String(publishing.length)}`);
    const [first] = publishing;
    if (first !== undefined) {
      const env = object(first.step.env) ?? {};
      const wanted = { SHA256_TOKENS: "tokens", SHA256_STYLES: "styles", SHA256_ELEMENTS: "elements" };
      const lacking = Object.entries(wanted).filter(([key, pkg]) => env[key] !== `\${{ needs.prepare.outputs.sha256-${pkg} }}`).map(([key]) => key);
      if (lacking.length > 0) add(release, ["jobs", "publish", "steps", first.index, "run"], "publish-verifies-checksums", `release-step publish must receive the digests of prepare's job outputs (${lacking.join(", ")} from needs.prepare.outputs.sha256-*)`);
    }
    // No checkout (-1) reads no sparse list, and its path gives the line of steps.
    const checkout = steps.findIndex((step) => usesText(step).startsWith("actions/checkout@"));
    // Stryker disable next-line StringLiteral: equivalent, a missing sparse-checkout gives no path, and a placeholder text in its place gives one path that is neither .node-version nor gates/, so neither list is the two paths
    const listed = text(object(steps[checkout]?.with)?.["sparse-checkout"]) ?? "";
    const sparse = listed.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "").sort(byCodeUnit);
    if (!equal(sparse, [".node-version", "gates/"])) add(release, ["jobs", "publish", "steps", checkout, "uses"], "publish-node-pin", "the publish job must check out only .node-version and gates/ (sparse-checkout)");
    const node = steps.findIndex((step) => usesText(step).startsWith("actions/setup-node@"));
    const nodeWith = object(steps[node]?.with) ?? {};
    // Stryker disable next-line StringLiteral: equivalent, a missing registry-url reads as text that is not npm's address, as no text but that address is
    const registry = text(nodeWith["registry-url"]) ?? "";
    const pinned = nodeWith["node-version-file"] === ".node-version" && nodeWith["node-version"] === undefined && /^https:\/\/registry\.npmjs\.org\/?$/.test(registry);
    if (!pinned) add(release, ["jobs", "publish", "steps", node, "uses"], "publish-node-pin", "the publish job must set up Node with actions/setup-node, node-version-file: .node-version and registry-url: https://registry.npmjs.org");
  }

  // node-pin: the pinned Node before any node or pnpm.
  for (const source of [release, dryRun]) {
    for (const item of jobs(source)) {
      const at = item.steps.findIndex((step) => runsNode().test(runText(step)) || step.uses === prepareAction);
      if (at === -1) continue;
      const before = item.steps.slice(0, at);
      const pinned = before.some((step) => step.uses === setupAction) || (source === release && item.id === "publish" && before.some((step) => usesText(step).startsWith("actions/setup-node@")));
      if (!pinned) add(source, ["jobs", item.id, "steps", at], "node-pin", `job ${item.id} runs node or pnpm before ${setupAction} sets up the pinned Node`);
    }
  }

  // digest-after-pack, rehearse-in-prepare, dry-run-via-release-step: the composite action.
  const steps = actionSteps(action);
  const runOf = (index: number): string => runText(steps[index] ?? {});
  const pack = steps.findIndex((_, index) => /\bpnpm\s+pack\b/.test(runOf(index)));
  if (pack === -1) add(action, ["runs", "steps"], "digest-after-pack", "the action has no pnpm pack step");
  else if (!/release-step\.ts\s+digest\b/.test(runOf(pack + 1))) add(action, ["runs", "steps", steps[pack + 1] === undefined ? pack : pack + 1], "digest-after-pack", "the step directly after pnpm pack must be release-step digest");
  for (const flag of ["--from-tarballs", "--rehearse"]) {
    if (!steps.some((_, index) => new RegExp(`install-check\\.ts\\s[^\\n]*${flag}\\b`).test(runOf(index)))) add(action, ["runs", "steps"], "rehearse-in-prepare", `the action does not run install-check ${flag}`);
  }
  if (!steps.some((_, index) => /release-step\.ts\s+dry-run\b/.test(runOf(index)))) add(action, ["runs", "steps"], "dry-run-via-release-step", "the action does not run release-step dry-run");
  steps.forEach((_, index) => {
    if (npmPublish().test(runOf(index))) add(action, ["runs", "steps", index, "run"], "dry-run-via-release-step", "the action runs npm publish itself; its publish dry run is release-step dry-run");
  });

  // dry-run-graph: the dry run's release-base, gates and prepare equal release.yml's but for the four allowed differences.
  const graph = ["release-base", "gates", "prepare"];
  for (const item of jobs(dryRun).filter((other) => ![...graph, "verdict"].includes(other.id))) {
    add(dryRun, ["jobs", item.id], "dry-run-graph", `job ${item.id} is not in release.yml's pre-approval graph; the dry run's only other job is verdict`);
  }
  for (const id of graph) {
    const ours = job(dryRun, id);
    const theirs = job(release, id);
    if (ours === undefined || theirs === undefined) {
      add(dryRun, ["jobs"], "dry-run-graph", `job ${id} is missing from ${ours === undefined ? "the dry run" : "release.yml"}`);
      continue;
    }
    const shape = (value: Json): Json => {
      const ignored = new Set(["name", "permissions", "environment", "concurrency", "steps"]);
      const rest: Json = Object.fromEntries(Object.entries(value).filter(([key]) => !ignored.has(key)));
      rest.needs = names(value.needs).sort(byCodeUnit);
      const inputs = object(value.with);
      if (inputs !== undefined) {
        const kept: Json = { ...inputs };
        delete kept.base;
        delete kept.release;
        rest.with = kept;
      }
      return rest;
    };
    const a = shape(theirs.value);
    const b = shape(ours.value);
    for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort(byCodeUnit)) {
      if (!equal(a[key], b[key])) add(dryRun, ["jobs", id, key], "dry-run-graph", `${id}'s ${key} differs from release.yml's`);
    }
    const expected = theirs.steps.map((step) => {
      const copy: Json = { ...step };
      const run = runText(step);
      if (checkTagStep().test(run)) copy.run = run.replace(/(release-step\.ts\s+check-tag)\b/, "$1 --no-tag");
      if (step.uses === prepareAction) {
        const inputs: Json = { ...(object(step.with) ?? {}) };
        delete inputs.tag;
        if (Object.keys(inputs).length === 0) delete copy.with;
        else copy.with = inputs;
      }
      return copy;
    });
    const at = Array.from({ length: Math.max(expected.length, ours.steps.length) }, (_, index) => index).find((index) => !equal(expected[index], ours.steps[index]));
    if (at !== undefined) {
      add(dryRun, ["jobs", id, "steps", at], "dry-run-graph", `${id}'s step ${String(at + 1)} differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)`);
    }
  }

  // dry-run-verdict.
  const verdict = job(dryRun, "verdict");
  if (verdict === undefined) {
    add(dryRun, ["jobs"], "dry-run-verdict", "the dry run has no verdict job named Release dry run");
  } else {
    if (verdict.value.name !== "Release dry run") add(dryRun, ["jobs", "verdict", "name"], "dry-run-verdict", "the verdict job must be named Release dry run");
    if (!equal(names(verdict.value.needs).sort(byCodeUnit), [...graph].sort(byCodeUnit))) add(dryRun, ["jobs", "verdict", "needs"], "dry-run-verdict", "the verdict job must need exactly release-base, gates and prepare");
    if (!["always()", "${{ always() }}"].includes(String(verdict.value.if))) add(dryRun, ["jobs", "verdict", "if"], "dry-run-verdict", "the verdict job must run with if: always(), so a skipped job cannot leave the check green");
    // With no step, reads is false.
    const body = JSON.stringify(verdict.steps);
    const reads = graph.every((id) => body.includes(`needs.${id}.result`)) && verdict.steps.some((step) => runText(step).includes("success"));
    if (verdict.steps.some((step) => step.uses !== undefined) || !reads) {
      add(dryRun, ["jobs", "verdict", "steps"], "dry-run-verdict", "the verdict job's run step must fail unless needs.release-base.result, needs.gates.result and needs.prepare.result are all success");
    }
  }
  for (const item of jobs(dryRun).filter((other) => other.id !== "verdict" && other.value.name === "Release dry run")) {
    add(dryRun, ["jobs", item.id, "name"], "dry-run-verdict", `job ${item.id} also carries the name Release dry run`);
  }

  // dry-run-concurrency.
  const concurrency = object(dryRun.value.concurrency);
  if (concurrency?.group !== "release-dry-run-${{ github.event.pull_request.number }}" || concurrency["cancel-in-progress"] !== true) {
    add(dryRun, ["concurrency"], "dry-run-concurrency", "the dry run's concurrency must be group release-dry-run-${{ github.event.pull_request.number }} with cancel-in-progress: true");
  }

  // signoff-skip-scope: ci.yml's Sign-off job is skipped only for release.yml's call.
  const signoff = job(ci, "signoff");
  if (signoff === undefined) {
    add(ci, ["jobs"], "signoff-skip-scope", "ci.yml has no signoff job");
  } else {
    if (signoff.value.if !== "${{ !inputs.release }}") add(ci, ["jobs", "signoff", "if"], "signoff-skip-scope", "the Sign-off job's only condition must be ${{ !inputs.release }}, so it runs on every pull request");
    signoff.steps.forEach((step, index) => {
      if (step.if !== undefined) add(ci, ["jobs", "signoff", "steps", index, "if"], "signoff-skip-scope", "a step of the Sign-off job has a condition");
      const env = object(step.env);
      if (runText(step).includes("gate:signoff") && (env?.BASE !== "${{ github.event.pull_request.base.sha }}" || env.HEAD !== "${{ github.event.pull_request.head.sha }}")) {
        add(ci, ["jobs", "signoff", "steps", index], "signoff-skip-scope", "the Sign-off range must be the pull request's (github.event.pull_request.base.sha to head.sha)");
      }
    });
  }

  // release-input-caller: the release input, declared under workflow_call with default false, true only from release.yml.
  const triggers = object(ci.value.on) ?? {};
  const declared = object(object(object(triggers.workflow_call)?.inputs)?.release);
  if (declared?.type !== "boolean" || declared.default !== false) add(ci, ["on", "workflow_call", "inputs", "release"], "release-input-caller", "ci.yml must declare the release input under workflow_call as a boolean with default false");
  for (const [trigger, value] of Object.entries(triggers)) {
    if (trigger !== "workflow_call" && object(object(value)?.inputs)?.release !== undefined) add(ci, ["on", trigger, "inputs", "release"], "release-input-caller", `the release input is declared under ${trigger}; only workflow_call may declare it`);
  }
  const wants = new Map<Source, boolean>([[release, true], [dryRun, false]]);
  for (const source of [...workflows, ...others]) {
    for (const item of jobs(source)) {
      if (!/(?:^|\/)\.github\/workflows\/ci\.yml(?:@|$)/.test(usesText(item.value))) continue;
      const value = object(item.value.with)?.release;
      const want = item.id === "gates" ? wants.get(source) : undefined;
      // A caller other than the two gates jobs wants no value (undefined).
      if (value !== want) {
        add(source, value === undefined ? ["jobs", item.id] : ["jobs", item.id, "with", "release"], "release-input-caller", want === undefined ? `job ${item.id} passes ci.yml's release input; only release.yml (true) and release-dry-run.yml (false) do` : `the gates job must pass release: ${String(want)}`);
      }
    }
  }
  return findings;
}

/** The gate's verdict on the texts: exit 2 when a file is missing or does not parse, else the findings or the pass line. */
export function releaseWorkflowVerdict(texts: WorkflowTexts): GateResult {
  const sources = [parse(releasePath, texts.release), parse(dryRunPath, texts.dryRun), parse(ciPath, texts.ci), parse(actionPath, texts.action), ...(texts.others ?? []).map((other) => parse(other.path, other.text))];
  const problem = sources.find((source): source is string => typeof source === "string");
  if (problem !== undefined) return { exit: 2, cause: `${gate}: could not run: ${problem}` };
  const [release, dryRun, ci, action, ...others] = sources as [Source, Source, Source, Source, ...Source[]];
  const findings = check(release, dryRun, ci, action, others).sort((a, b) => {
    const [pa, pb] = [a.location, b.location] as [{ path: string; line: number }, { path: string; line: number }];
    if (pa.path === pb.path) return pa.line - pb.line;
    // Stryker disable next-line EqualityOperator: equivalent, the paths differ here, so < and <= agree
    return pa.path < pb.path ? -1 : 1;
  });
  if (findings.length === 0) return { exit: 0, summary: `${gate}: ${plural(4 + others.length, "file")} checked against ${plural(workflowRules.length, "rule")}, no finding` };
  const files = new Set(findings.map((finding) => (finding.location as { path: string }).path)).size;
  return { exit: 1, findings, summary: `${gate}: ${plural(findings.length, "finding")} in ${plural(files, "file")}` };
}
