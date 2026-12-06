import { execFileSync } from "node:child_process";
import { realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const revision = "ee4c80797483eb35c887d6f991c483d5edb00726";
const tree = "0e9031ee5b28181bb00f3740ab5b625c10598e2d";
const axeFile = "gates/test/integration/axe.test.ts";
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
const receipt = { revision, tree, selected: [], files: [], cases: [], moduleErrors: [], unhandledErrors: [] };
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
  if (typeof error === "string") return { name: null, message: privateText(error, 4096) };
  if (typeof error !== "object" || error === null) return { name: null, message: null };
  const property = (key) => {
    try { return error[key]; }
    catch { trimmed = true; return undefined; }
  };
  const name = property("name"), message = property("message"), cause = property("cause");
  const detail = { name: privateText(name, 256), message: privateText(message, 4096),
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
        if (file === axeFile || result.state === "failed") {
          receipt.cases.push({ file, project, name: test.fullName, sourceLine: test.location?.line ?? null,
            state: result.state, durationMs: test.diagnostic()?.duration ?? null, errors: errorsOf(result.errors ?? []) });
        }
      }
      receipt.files.push({ file, project, state: module.state(), cases: tests.length, states: counts });
      const errors = module.errors();
      if (errors.length > 0) receipt.moduleErrors.push({ file, project, errors: errorsOf(errors, 2) });
    }
    incomplete = seen.size !== expected.size || receipt.cases.filter(({ file }) => file === axeFile).length !== 4;
  }, true);
} catch (error) {
  incomplete = true;
  receipt.observerError = errorDetails(error);
}

receipt.truncated = trimmed;
receipt.incomplete = incomplete;
const limit = 512 * 1024;
const encode = (observation) => Buffer.from(JSON.stringify(observation) + "\n");
let bytes = encode(receipt);
if (bytes.length > limit) {
  trimmed = true;
  receipt.truncated = true;
  receipt.payloadOmitted = "error details exceeded byte budget";
  for (const row of [...receipt.cases, ...receipt.moduleErrors]) row.errors.retained = [];
  if (receipt.unhandledErrors.retained) receipt.unhandledErrors.retained = [];
  bytes = encode(receipt);
}
if (bytes.length > limit) {
  bytes = encode({ revision, tree, truncated: true, incomplete: true,
    payloadOmitted: "receipt exceeded byte budget", selected: receipt.selected,
    files: receipt.files, cases: receipt.cases.filter(({ file }) => file === axeFile) });
}
if (bytes.length > limit) {
  bytes = encode({ revision, tree, truncated: true, incomplete: true,
    payloadOmitted: "receipt exceeded byte budget", selected: receipt.selected, files: receipt.files });
}
writeFileSync(output, bytes, { flag: "wx", mode: 0o600 });
if (incomplete || trimmed) {
  process.exitCode = 2;
} else if (receipt.unhandledErrors.count !== 0 || receipt.moduleErrors.length !== 0 ||
    receipt.files.some(({ state, cases, states }) => state !== "passed" || cases === 0 || cases !== states.passed)) {
  process.exitCode = 1;
}
