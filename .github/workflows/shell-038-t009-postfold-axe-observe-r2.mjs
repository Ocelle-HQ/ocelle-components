import { execFileSync } from "node:child_process";
import { realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const revision = "ea22ebb1f60988fd27789051fd2eb0528e90b47b";
const tree = "fb74cdb3ad5c09bd15fb4a7046e45a72a9727417";
const axeFile = "gates/test/integration/axe.test.ts";
const axeName = "axe gate (gates/bin/axe.ts) > audits the repository's 840 story-themes and exits 0, the Prose document's ten, the overflowing code-block stories' thirty-six, the scrolling listbox story's twelve and the data table stories' seventy-four color-contrast-incomplete nodes excepted and no other result (US3 scenarios 1 and 5, FR-029; 014 FR-051)";
const expected = new Map([
  ["packages/elements/test/personal-rail.test.ts", "elements (chromium)"],
  ["packages/elements/test/browser/personal-rail.test.ts", "elements-browser"],
  ...["axe", "plant-repo", "storybook-build", "visual-capture", "visual-findings", "visual"]
    .map((name) => [`gates/test/integration/${name}.test.ts`, "gates-integration"]),
]);

const root = realpathSync(process.cwd());
const output = process.argv[2];
if (process.argv.length !== 3 || !output || !isAbsolute(output) ||
    resolve(output) !== output || realpathSync(dirname(output)) !== dirname(output) ||
    output === root || output.startsWith(root + "/")) {
  throw new Error("supply one absolute new receipt path outside the checkout");
}
const identity = execFileSync("/usr/bin/git", ["rev-parse", "HEAD", "HEAD^{tree}"], { cwd: root, encoding: "utf8" });
if (identity !== `${revision}\n${tree}\n`) throw new Error("unexpected diagnostic checkout identity");

const { testFile, withVitest } = await import(pathToFileURL(join(root, "gates/lib/vitest-run.ts")).href);
const receipt = { revision, tree, selected: [], files: [], target: null, moduleErrors: [], unhandledErrors: [] };
let incomplete = false;
let trimmed = false;

function privateText(value, max) {
  if (typeof value !== "string") return null;
  let str = value;
  for (const [prefix, label] of [[root, "<checkout>"], [process.env.RUNNER_TEMP, "<runner-temp>"],
    [process.env.TMPDIR, "<tmp>"], [process.env.HOME, "<home>"]]) {
    if (typeof prefix === "string" && prefix.startsWith("/") && prefix.length > 1) str = str.replaceAll(prefix, label);
  }
  if (str.length > max) {
    trimmed = true;
    return str.slice(0, max);
  }
  return str;
}

function errorDetails(error, depth = 0) {
  if (typeof error === "string") return { name: null, message: privateText(error, 4096), stack: null };
  if (typeof error !== "object" || error === null) return { name: null, message: null, stack: null };
  const property = (key) => {
    try { return error[key]; }
    catch { trimmed = true; return undefined; }
  };
  const name = property("name"), message = property("message"), stack = property("stack"), cause = property("cause");
  const detail = { name: privateText(name, 256), message: privateText(message, 4096), stack: privateText(stack, 12000),
    code: privateText(property("code"), 64), syscall: privateText(property("syscall"), 64) };
  if (cause !== undefined && depth < 2) detail.cause = errorDetails(cause, depth + 1);
  if (cause !== undefined && depth === 2) trimmed = true;
  return detail;
}

function errorsOf(errors, max = 4) {
  if (errors.length > max) trimmed = true;
  return { count: errors.length, retained: errors.slice(0, max).map((error) => errorDetails(error)) };
}

try {
  await withVitest(root, async (context) => {
    const specs = await context.globTestSpecifications();
    // The normal head worker preserves inventory order and applies no test-name pattern.
    const selected = specs.map((spec) => ({ ...testFile(root, spec), spec }))
      .filter(({ file }) => expected.has(file));
    if (selected.length !== expected.size || new Set(selected.map(({ file }) => file)).size !== expected.size ||
        selected.some(({ file, project }) => expected.get(file) !== project)) {
      throw new Error("stock Vitest discovery disagrees with the linked eight-file head");
    }
    receipt.selected = selected.map(({ file, project }) => ({ file, project }));
    const run = await context.runTestSpecifications(selected.map(({ spec }) => spec));
    receipt.unhandledErrors = errorsOf(run.unhandledErrors);
    const seen = new Set();
    for (const module of run.testModules) {
      const file = relative(root, module.moduleId);
      const project = module.project.name;
      if (expected.get(file) !== project || seen.has(file)) throw new Error("unexpected or repeated completed module");
      seen.add(file);
      const tests = [...module.children.allTests()];
      if (tests.length > 256) throw new Error("module inventory exceeds diagnostic bound");
      const counts = {};
      for (const test of tests) {
        const result = test.result();
        counts[result.state] = (counts[result.state] ?? 0) + 1;
        if (file === axeFile && test.fullName === axeName) {
          if (receipt.target !== null) throw new Error("duplicate repository Axe case");
          receipt.target = { file, project, name: axeName, state: result.state,
            durationMs: test.diagnostic()?.duration ?? null, errors: errorsOf(result.errors ?? []) };
        }
      }
      receipt.files.push({ file, project, state: module.state(), cases: tests.length, states: counts });
      const errors = module.errors();
      if (errors.length > 0) receipt.moduleErrors.push({ file, project, errors: errorsOf(errors, 2) });
    }
    incomplete = seen.size !== expected.size || receipt.target === null;
  }, true);
} catch (error) {
  incomplete = true;
  receipt.observerError = errorDetails(error);
}

receipt.truncated = trimmed;
receipt.incomplete = incomplete;
let bytes = Buffer.from(JSON.stringify(receipt, null, 2) + "\n");
if (bytes.length > 512 * 1024) {
  trimmed = true;
  receipt.truncated = true;
  receipt.payloadOmitted = "module and unhandled error details exceeded byte budget";
  for (const module of receipt.moduleErrors) module.errors.retained = [];
  if (receipt.unhandledErrors.retained) receipt.unhandledErrors.retained = [];
  bytes = Buffer.from(JSON.stringify(receipt, null, 2) + "\n");
}
if (bytes.length > 512 * 1024) {
  bytes = Buffer.from(JSON.stringify({ revision, tree, truncated: true, incomplete: true,
    payloadOmitted: "receipt exceeded byte budget",
    target: receipt.target === null ? null : { file: axeFile, project: "gates-integration", name: axeName, state: receipt.target.state,
      durationMs: receipt.target.durationMs, errors: { count: receipt.target.errors.count,
        retained: receipt.target.errors.retained.slice(0, 1).map(({ name, message }) => ({ name, message })) } } }) + "\n");
}
writeFileSync(output, bytes, { flag: "wx", mode: 0o600 });
if (incomplete || trimmed) {
  process.exitCode = 2;
} else if (receipt.unhandledErrors.count !== 0 || receipt.moduleErrors.length !== 0 ||
    receipt.files.some(({ state, cases, states }) => state !== "passed" || cases === 0 || cases !== states.passed)) {
  process.exitCode = 1;
}
