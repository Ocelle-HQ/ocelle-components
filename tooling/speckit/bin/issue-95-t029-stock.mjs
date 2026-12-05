import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const payload = "20986f737b2ee0ae14130434f7678dce5ba0c841";
const tree = "7173f264a42fa406be36e84bee3aa0d319ce3179";
const base = "bba4a28db59585c8eebb9ee4ab8c306666359428";
const source = "packages/elements/src/workflow-canvas-custom-clip.ts";
const selector = `${source}:691-720`;
const reportPath = "reports/mutation/mutation-elements.json";
const limit = 8 * 1024 * 1024;
const planHash = "27a0cf84b450d5611d57743876ca0a3a80517866892bb120711125be8e83e607";
const planDiagnosticHash = "dd85a10bb7e83381a392eb058fb84e11ec83a2f422c02a947f1b1294fd678374";
const pinnedBlobs = {
  "gates/bin/mutation.ts": "9a446d3bab8ad2559d50430758f267c50fb05899",
  "pnpm-lock.yaml": "7b883ac9dbdd3866f907a7102f401575bb1f1a69",
  ".github/actions/setup/action.yml": "3c8211a282364e46895d9bdc0d173f85402fddbf",
  ".github/workflows/ci.yml": "ca6d20036f6bc61ba3f4116f68574796dfbebf52",
  "stryker.elements.config.json": "f1a52542503f80fbe36da9271db6b1ebb7846957",
  "vitest.config.ts": "17893af3f8df99853603ce595573c5b5a46fe60d",
  "vitest.mutation.elements.config.ts": "1f258ed297a5a7e8e932e8f54b016d75cae4ef48",
  [source]: "1119289a52fe14b573870beee405f640d84a2142",
  "packages/elements/test/workflow-canvas-viewport.test.ts": "128f5d97cb6de75c0ee88f62a679fab5b6e57987",
};
const statuses = new Set(["Killed", "Survived", "NoCoverage", "Timeout", "RuntimeError", "CompileError", "Ignored"]);
const mutatorNames = new Set([
  "ArithmeticOperator", "ArrayDeclaration", "BlockStatement", "BooleanLiteral", "ConditionalExpression",
  "EqualityOperator", "LogicalOperator", "MethodExpression", "OptionalChaining", "Regex", "StringLiteral",
]);
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const digest = (data) => createHash("sha256").update(data).digest("hex");

function requireEvidence(condition) {
  if (!condition) throw new Error("T029 evidence validation failed");
}

function boundedReport(path) {
  const identity = lstatSync(path);
  requireEvidence(identity.isFile() && identity.size <= limit);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    requireEvidence(stat.isFile() && stat.dev === identity.dev && stat.ino === identity.ino && stat.size === identity.size);
    const data = Buffer.alloc(stat.size + 1);
    let offset = 0;
    while (offset < data.length) {
      const count = readSync(fd, data, offset, data.length - offset, offset);
      if (count === 0) break;
      offset += count;
    }
    const after = fstatSync(fd);
    requireEvidence(offset === stat.size && after.size === stat.size && after.mtimeMs === stat.mtimeMs);
    return data.subarray(0, offset);
  } finally {
    closeSync(fd);
  }
}

function collect(stream) {
  const chunks = [];
  let size = 0;
  let overflow = false;
  stream.on("data", (chunk) => {
    if (overflow) return;
    if (size + chunk.length > limit) {
      overflow = true;
      return;
    }
    size += chunk.length;
    chunks.push(chunk);
  });
  return () => ({ bytes: Buffer.concat(chunks, size), overflow });
}

async function observe(command, args, folder, name) {
  const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
  const stdout = collect(child.stdout);
  const stderr = collect(child.stderr);
  const code = await new Promise((accept, reject) => {
    child.once("error", reject);
    child.once("close", accept);
  });
  const out = stdout();
  const err = stderr();
  writeFileSync(join(folder, `${name}.stdout`), out.bytes, { flag: "wx" });
  writeFileSync(join(folder, `${name}.stderr`), err.bytes, { flag: "wx" });
  requireEvidence(!out.overflow && !err.overflow && Number.isInteger(code));
  return { code, stdout: out.bytes, stderr: err.bytes };
}

export function admitPlan(bytes, diagnostics) {
  requireEvidence(digest(bytes) === planHash && digest(diagnostics) === planDiagnosticHash);
  const rows = JSON.parse(bytes.toString("utf8"));
  requireEvidence(Array.isArray(rows) && rows.length === 38 && rows[29]?.files === selector && rows[29]?.lines === 30);
  requireEvidence(rows.flatMap(({ files }) => files.split(",")).filter((entry) => entry === selector).length === 1);
}

function position({ line, column }) {
  requireEvidence(Number.isSafeInteger(line) && line >= 691 && line <= 720 &&
    Number.isSafeInteger(column) && column >= 0);
  return { line, column };
}

export function publicMutants(inventory) {
  requireEvidence(inventory.length > 0 && inventory.length <= 2048);
  return inventory.map(({ path, location, mutatorName, replacement, status, static: staticCoverage, coveredBy }) => {
    requireEvidence(path === source && statuses.has(status) && mutatorNames.has(mutatorName));
    requireEvidence(typeof staticCoverage === "boolean" && (replacement === undefined || typeof replacement === "string"));
    requireEvidence(coveredBy.every(({ file, name }) => typeof file === "string" && typeof name === "string"));
    const start = position(location.start);
    const end = position(location.end);
    requireEvidence(start.line < end.line || (start.line === end.line && start.column <= end.column));
    return {
      start,
      end,
      mutator: mutatorName,
      status,
      replacementSha256: replacement === undefined ? null : digest(replacement),
      static: staticCoverage,
      coverCount: coveredBy.length,
      coverageSha256: digest(JSON.stringify(coveredBy.map(({ file, name }) => [file, name]))),
    };
  });
}

export function validateNativeReport(report, root, sourceBytes) {
  const { config, files, framework, projectRoot, schemaVersion, thresholds } = report;
  requireEvidence(projectRoot === root && schemaVersion === "1.0" &&
    framework?.name === "StrykerJS" && framework.version === "10.1.1");
  const equals = (value, expected) => JSON.stringify(value) === JSON.stringify(expected);
  requireEvidence(config?.configFile === "stryker.elements.config.json" &&
    equals(config.mutate, [selector]) && config.testRunner === "vitest" &&
    config.vitest?.configFile === "vitest.mutation.elements.config.ts" && config.vitest.related === false &&
    config.coverageAnalysis === "perTest" && config.concurrency === 8 &&
    equals(config.checkers, ["typescript"]) && config.tsconfigFile === "tsconfig.json" &&
    config.dryRunOnly === false && config.dryRunTimeoutMinutes === 45 && config.incremental === false &&
    config.inPlace === false && config.ignoreStatic === false && equals(config.testFiles, []) &&
    equals(config.reporters, ["json", "clear-text"]));
  requireEvidence(thresholds?.high === 100 && thresholds.low === 100 && thresholds.break === 100 &&
    config.thresholds?.high === 100 && config.thresholds.low === 100 && config.thresholds.break === 100);
  const reportTarget = config.jsonReporter?.fileName;
  requireEvidence(typeof reportTarget === "string" && resolve(root, reportTarget) === reportTarget &&
    /^reports\/mutation\/\.gate-[A-Za-z0-9]{6}\/report\.json$/.test(relative(root, reportTarget)));
  requireEvidence(files !== null && typeof files === "object" && !Array.isArray(files) &&
    equals(Object.keys(files), [source]));
  const item = files[source];
  requireEvidence(item?.language === "typescript" && typeof item.source === "string" &&
    Buffer.from(item.source).equals(sourceBytes) && Array.isArray(item.mutants) && item.mutants.length > 0);
  const ids = item.mutants.map(({ id }) => id);
  requireEvidence(ids.every((id) => typeof id === "string" && /^\d+$/.test(id)) && new Set(ids).size === ids.length);
  return ids;
}

const plural = (count, singular, multiple = singular + "s") => `${count} ${count === 1 ? singular : multiple}`;

export function verifyTerminal(stdout, code, verdict, scan) {
  const findings = verdict.findings.length + scan.findings.length;
  const counts = [
    plural(verdict.timeouts.length, "timeout"),
    plural(verdict.compileErrors.length, "compile error"),
    plural(verdict.zeroEntries.length, "zero-mutant entry", "zero-mutant entries"),
  ].join(", ");
  const summary = code === 1
    ? `mutation: ${plural(findings, "finding")} in 1 changed file (${plural(verdict.mutants, "mutant")} on changed lines; ${counts})`
    : `mutation: ${plural(verdict.mutants, "mutant")} on the changed lines of 1 file, none survived; ${counts}; ${plural(scan.records.length, "equivalent record")}`;
  requireEvidence(code === (findings === 0 ? 0 : 1) && stdout.trimEnd().split("\n").at(-1) === summary &&
    stdout.split("\n").filter((line) => /^(?:mutation: \d+ findings? in |mutation: \d+ mutants? on the changed lines of )/.test(line)).length === 1);
}

export function initialTiming(stderr) {
  const pattern = /^mutation: initial test run \(stryker\.elements\.config\.json\): passed; (\d+) tests?; (\d+(?:\.\d+)?) ms$/gm;
  const matches = [...stderr.matchAll(pattern)];
  requireEvidence(matches.length === 1);
  const tests = Number(matches[0][1]);
  const elapsedMs = Number(matches[0][2]);
  requireEvidence(Number.isSafeInteger(tests) && tests > 0 && elapsedMs > 0 && elapsedMs <= 2700000);
  return { tests, elapsedMs };
}

function verifyCheckout() {
  requireEvidence(git("rev-parse", "HEAD") === payload && git("rev-parse", "HEAD^{tree}") === tree);
  requireEvidence(git("status", "--porcelain") === "");
  for (const [file, blob] of Object.entries(pinnedBlobs)) {
    requireEvidence(git("hash-object", "--no-filters", file) === blob);
  }
  const lock = boundedReport("node_modules/.pnpm/lock.yaml");
  return digest(lock);
}

function executableEvidence(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    requireEvidence(stat.isFile() && stat.size > 0 && stat.size <= 512 * 1024 * 1024 && (stat.mode & 0o111) !== 0);
    const hash = createHash("sha256");
    const buffer = Buffer.alloc(1024 * 1024);
    let offset = 0;
    while (offset < stat.size) {
      const count = readSync(fd, buffer, 0, Math.min(buffer.length, stat.size - offset), offset);
      requireEvidence(count > 0);
      hash.update(buffer.subarray(0, count));
      offset += count;
    }
    const after = fstatSync(fd);
    requireEvidence(after.size === stat.size && after.mtimeMs === stat.mtimeMs && lstatSync(path).ino === stat.ino);
    return { bytes: stat.size, sha256: hash.digest("hex") };
  } finally {
    closeSync(fd);
  }
}

function runtime() {
  const installed = createRequire(resolve("package.json"));
  const packageVersion = (name) => installed(`${name}/package.json`).version;
  const pnpm = execFileSync("pnpm", ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const versions = {
    node: process.version,
    pnpm,
    vitest: packageVersion("vitest"),
    stryker: packageVersion("@stryker-mutator/core"),
    playwright: packageVersion("playwright"),
  };
  requireEvidence(JSON.stringify(versions) === JSON.stringify({
    node: "v26.13.0", pnpm: "12.16.1", vitest: "5.0.5", stryker: "10.1.1", playwright: "1.64.1",
  }));
  requireEvidence(!process.env.OCELLE_CHROMIUM_PATH);
  const playwright = createRequire(installed.resolve("playwright/package.json"));
  const core = dirname(playwright.resolve("playwright-core/package.json"));
  const browserRegistry = join(core, "browsers.json");
  const { registry } = playwright(join(core, "lib/coreBundle.js")).registry;
  const chromium = JSON.parse(boundedReport(browserRegistry).toString("utf8")).browsers
    .filter(({ name }) => name === "chromium" || name === "chromium-headless-shell")
    .map(({ name, revision, browserVersion }) => {
      requireEvidence(/^\d+$/.test(revision) && /^\d+(\.\d+)+$/.test(browserVersion));
      const executable = registry.findExecutable(name).executablePath();
      requireEvidence(typeof executable === "string" && executable.includes(revision));
      return { name, revision, browserVersion, ...executableEvidence(executable) };
    });
  requireEvidence(chromium.length === 2);
  return { ...versions, chromium, configuredBrowser: "chromium-headless-shell" };
}

function identity() {
  const { GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt, GITHUB_SHA: carrier, ImageVersion: imageVersion } = process.env;
  requireEvidence(/^\d+$/.test(run) && attempt === "1" && /^[0-9a-f]{40}$/.test(carrier));
  requireEvidence(/^\d+(\.\d+)+$/.test(imageVersion));
  return { run, attempt, carrier, image: `ubuntu24/${imageVersion}/Linux/X64` };
}

function publish(out, filename, value) {
  writeFileSync(join(out, filename), JSON.stringify(value) + "\n", { flag: "wx" });
}

async function main() {
  const temp = process.env.RUNNER_TEMP;
  const out = join(temp, "issue-95-t029-public");
  mkdirSync(out, { mode: 0o700 });
  const raw = mkdtempSync(join(temp, "issue-95-t029-raw."));
  let stage = "admission";
  let gateExit = null;
  try {
    const run = identity();
    const tools = runtime();
    const installedLockSha256 = verifyCheckout();
    const inputHashes = { pinnedBlobs, installedLockSha256 };
    const planArgs = ["--silent", "run", "gate:mutation", "--", "--base", base, "--plan"];
    const gateArgs = ["run", "gate:mutation", "--", "--base", base, "--files", selector];

    stage = "plan";
    const planned = await observe("pnpm", planArgs, raw, "plan");
    requireEvidence(planned.code === 0);
    admitPlan(planned.stdout, planned.stderr);
    const { changedFiles, mutateSpecs, scopePathspecs } = await import(pathToFileURL(resolve("gates/lib/mutation/ranges.ts")));
    const { selectFiles } = await import(pathToFileURL(resolve("gates/lib/mutation/shards.ts")));
    const changed = changedFiles(git("diff", "--unified=0", "--no-color", "--no-ext-diff", base, "--", ...scopePathspecs));
    const selected = selectFiles(changed, selector);
    requireEvidence("files" in selected && JSON.stringify(mutateSpecs(selected.files)) === JSON.stringify([selector]));
    requireEvidence(lstatSync(reportPath, { throwIfNoEntry: false }) === undefined);
    writeFileSync(join(out, "ordinary-plan.json"), planned.stdout, { flag: "wx" });
    publish(out, "identity.json", {
      ...run, scope: "single-stock-row", head: payload, tree, base, ordinal: 30, selector,
      tools, inputHashes, planSha256: planHash, planDiagnosticSha256: planDiagnosticHash, command: ["pnpm", ...gateArgs],
    });

    stage = "gate";
    const started = Date.now();
    const observed = await observe("pnpm", gateArgs, raw, "gate");
    const finished = Date.now();
    gateExit = observed.code;
    requireEvidence(verifyCheckout() === installedLockSha256 &&
      JSON.stringify(runtime()) === JSON.stringify(tools));
    requireEvidence(gateExit === 0 || gateExit === 1);

    stage = "report";
    const report = boundedReport(reportPath);
    const sourceBytes = boundedReport(source);
    const nativeIds = validateNativeReport(JSON.parse(report.toString("utf8")), process.cwd(), sourceBytes);
    const { classifyMutants, compactMutantInventory } = await import(pathToFileURL(resolve("gates/lib/mutation/report.ts")));
    const { scanRecords } = await import(pathToFileURL(resolve("gates/lib/mutation/records.ts")));
    const runInput = {
      report: report.toString("utf8"), exitCode: gateExit,
      output: observed.stdout.toString("utf8") + observed.stderr.toString("utf8"),
    };
    const inventory = compactMutantInventory(runInput, selected.files);
    const verdict = classifyMutants(runInput, selected.files);
    const scan = scanRecords(selected.files[0], sourceBytes.toString("utf8"));
    requireEvidence(inventory.ok && verdict.ok && verdict.mutants === inventory.mutants.length);
    verifyTerminal(observed.stdout.toString("utf8"), gateExit, verdict, scan);
    const mutants = publicMutants(inventory.mutants)
      .map((mutant, index) => ({ nativeId: nativeIds[index], ...mutant }));
    const initial = initialTiming(observed.stderr.toString("utf8"));
    requireEvidence(finished >= started + initial.elapsedMs);
    const statuses = {};
    for (const { status } of mutants) statuses[status] = (statuses[status] ?? 0) + 1;
    publish(out, "result.json", {
      complete: true, gateExit, started, finished, initial, statuses, mutants,
      custody: "producer-hashes-only",
      producer: Object.fromEntries(Object.entries({ report, stdout: observed.stdout, stderr: observed.stderr })
        .map(([name, data]) => [name, { bytes: data.length, sha256: digest(data) }])),
    });
    console.log("T029 stock capture completed. Public artifact contains the allowlisted projection.");
    return gateExit;
  } catch {
    const failure = { complete: false, stage, gateExit };
    publish(out, "failure.json", failure);
    console.error(`T029 stock capture inconclusive at ${stage}.`);
    return 2;
  }
}

if (import.meta.main) {
  try {
    process.exitCode = await main();
  } catch {
    console.error("T029 stock capture failed before a public receipt could be written.");
    process.exitCode = 2;
  }
}
