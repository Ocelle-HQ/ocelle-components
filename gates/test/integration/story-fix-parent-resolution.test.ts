import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { expect, it } from "vitest";

const repository = resolve(import.meta.dirname, "../../..");
const feature = "specs/001-fix-parent";
const reviews = `${feature}/reviews/phase-1`;
const progress = "src/progress.ts";
const project = "fixture";
const config = ".specify/extensions/story/story-config.yml";
const phaseTest = "test/phase.test.ts";
const fixTest = "test/fix.test.ts";
const headTest = "test/head.test.ts";

function fixtureEnvironment(): NodeJS.ProcessEnv {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
  return { ...clean, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_NO_REPLACE_OBJECTS: "1" };
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd, env: fixtureEnvironment(), encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }).trim();
}

function write(root: string, path: string, bytes: string | Buffer): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), bytes);
}

function commit(root: string, title: string): string {
  git(root, "add", "--all");
  git(root, "commit", "-s", "--quiet", "-m", title);
  return git(root, "rev-parse", "HEAD");
}

function copyStockTools(root: string): void {
  // The stock tools are copied from HEAD's blobs, never from the working tree: the fixture replays the committed
  // tool code, and the checkout can legitimately carry uncommitted mission edits (the 076 orchestrator fixes in
  // gates/lib) that must not leak into the replay. The former "working tree equals HEAD" guard refused a dirty
  // checkout to catch exactly that leak; reading the committed bytes keeps the guarantee — the fixture's stock
  // tools are HEAD's blobs by construction — independent of the checkout's dirt.
  const entries = git(repository, "ls-tree", "-r", "-z", "HEAD", "--",
    "gates/bin/story-evidence.ts", "gates/lib", ".specify/scripts/bash", ".specify/extensions/story/scripts",
    config, "tooling/speckit/bin/redact-sandbox-paths.sh").split("\0").filter(Boolean);
  for (const entry of entries) {
    const [meta, path] = entry.split("\t");
    const [mode, type, sha] = (meta ?? "").split(" ");
    if (type !== "blob" || (mode !== "100644" && mode !== "100755") || path === undefined || sha === undefined) {
      throw new Error(`Unexpected stock tool tree entry: ${entry}`);
    }
    const bytes = execFileSync("git", ["cat-file", "blob", sha], { cwd: repository, env: fixtureEnvironment() });
    write(root, path, bytes);
    chmodSync(join(root, path), mode === "100755" ? 0o755 : 0o644);
  }
  // Fixture-only dependency linking leaves the copied stock command and native worker untouched.
  write(root, config, readFileSync(join(root, config), "utf8").replace(/^setup_command:.*$/m,
    'setup_command: "ln -s "$OCELLE_EVIDENCE_MODULES" node_modules"'));
}

function story(root: string, name: "base" | "red" | "tdd-check", ...args: string[]): unknown {
  const result = spawnSync("bash", [`.specify/extensions/story/scripts/${name}.sh`, "1", ...args], {
    cwd: root, encoding: "utf8", timeout: 60_000, maxBuffer: 8 * 1024 * 1024,
    env: { ...fixtureEnvironment(), SPECIFY_FEATURE_DIRECTORY: feature, SPECIFY_FEATURE_NO_PERSIST: "1",
      OCELLE_EVIDENCE_MODULES: join(repository, "node_modules") },
  });
  expect({ status: result.status, signal: result.signal, error: result.error }).toEqual({ status: 0, signal: null, error: undefined });
  return JSON.parse(result.stdout) as unknown;
}

function source(upstream: string, fix: string): string {
  return `export const progress = { upstream: "${upstream}", fix: "${fix}" };\n`;
}

function testContent(imported: string, test: string, expression: string): string {
  return `import { expect, it } from "vitest";\n${imported}\nit("${test}", () => ${expression});\n`;
}

function fixTestContent(expectedUpstream: "before" | "after"): string {
  return [
    'import { expect, it } from "vitest";',
    'import { progress } from "../src/progress.ts";',
    'it("proves the signed fix behavior", () => {',
    `  if (progress.upstream !== "${expectedUpstream}") throw new Error("worker did not receive required upstream progress");`,
    '  expect(progress.fix).toBe("fixed");',
    '});',
    "",
  ].join("\n");
}

function snapshotId(root: string, tree: string, original: string, upstream: string): string {
  const identity = "Ocelle Spec Kit <spec-kit@ocelle.invalid> 0 +0000";
  const bytes = `tree ${tree}\nparent ${original}\nparent ${upstream}\nauthor ${identity}\ncommitter ${identity}\n\nSpec Kit replay snapshot\n`;
  return execFileSync("git", ["hash-object", "-t", "commit", "--stdin"], { cwd: root, env: fixtureEnvironment(),
    encoding: "utf8", input: bytes }).trim();
}

function resolutionEntry(root: string, base: string, original: string, upstream: string, producer: string) {
  const raw = spawnSync("git", ["merge-tree", "--write-tree", "--no-messages", "-z", original, upstream], {
    cwd: root, env: fixtureEnvironment(), maxBuffer: 64 * 1024,
  });
  expect({ status: raw.status, signal: raw.signal, error: raw.error }).toEqual({ status: 1, signal: null, error: undefined });
  const [rawTree, ...records] = raw.stdout.toString("utf8").split("\0");
  if (rawTree === undefined || !/^[a-f0-9]{40}$/.test(rawTree)) throw new Error("Missing raw fixture merge tree");
  expect(records.pop()).toBe("");
  const stages = records.map((record) => {
    const fields = /^(100644) ([a-f0-9]{40}) ([123])\t(src\/progress\.ts)$/.exec(record);
    if (fields === null) throw new Error("Unexpected fixture conflict stage");
    const [, mode, blob, stage, path] = fields;
    return { mode, blob, stage: Number(stage), path };
  });
  expect(stages).toEqual([base, original, upstream].map((revision, index) => ({
    mode: "100644", stage: index + 1, path: progress, blob: git(root, "rev-parse", `${revision}:${progress}`),
  })));
  expect(git(root, "show", `${original}:${progress}`)).toBe(source("before", "pending").trimEnd());
  expect(git(root, "show", `${upstream}:${progress}`)).toBe(source("after", "before").trimEnd());

  const replacement = source("after", "pending");
  const file = `${reviews}/replay-resolution-files/0.txt`;
  write(root, file, replacement);
  const blob = git(root, "hash-object", "-w", "--no-filters", "--", file);
  const scratch = mkdtempSync(join(root, ".git", "projection-"));
  try {
    const indexGit = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8",
      env: { ...fixtureEnvironment(), GIT_INDEX_FILE: join(scratch, "index") } }).trim();
    indexGit("read-tree", rawTree);
    indexGit("update-index", "--add", "--cacheinfo", `100644,${blob},${progress}`);
    const resolvedTree = indexGit("write-tree");
    expect(git(root, "diff-tree", "--no-commit-id", "--name-only", "-r", rawTree, resolvedTree)).toBe(progress);
    expect(git(root, "show", `${resolvedTree}:${progress}`)).toBe(replacement.trimEnd());
    return { label: "fix-1", producer, original, rawTree, stages, resolvedTree, replacements: [
      { path: progress, file, mode: "100644", blob, sha256: createHash("sha256").update(replacement).digest("hex") },
    ] };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

it("replays one exact reviewed fix-parent conflict without altering the ordinary stock refusal", () => {
  const root = mkdtempSync(join(tmpdir(), "ocelle-fix-parent-"));
  try {
    git(root, "init", "--quiet", "--initial-branch=feature");
    git(root, "config", "user.name", "Replay Fixture");
    git(root, "config", "user.email", "replay-fixture@example.com");
    git(root, "config", "commit.gpgsign", "false");
    symlinkSync(join(repository, "node_modules"), join(root, "node_modules"), "dir");
    write(root, ".gitignore", "node_modules\n/reports/\n");
    write(root, "package.json", '{"type":"module"}\n');
    write(root, "vitest.config.mjs", 'export default {test:{name:"fixture",include:["test/**/*.test.ts"]}};\n');
    write(root, `${feature}/plan.md`, "# Exact fix-parent fixture\n");
    write(root, `${feature}/tasks.md`, "## Phase 1: Compare historical snapshots\n");
    copyStockTools(root);
    write(root, "src/phase.ts", 'export const phase = "before";\n');
    write(root, progress, source("before", "before"));
    const base = commit(root, "prepare fixture and exact stock tools");
    expect(story(root, "base")).toMatchObject({ base });

    write(root, phaseTest, testContent('import { phase } from "../src/phase.ts";', "proves the original phase behavior", 'expect(phase).toBe("ready")'));
    const phaseRed = commit(root, "add signed phase red");
    expect(story(root, "red", "phase")).toMatchObject({ sha: phaseRed, red: true, recorded: true });
    write(root, "src/phase.ts", 'export const phase = "ready";\n');
    write(root, progress, source("before", "pending"));
    const fixParent = commit(root, "implement phase and retain pre-fix state");
    write(root, fixTest, fixTestContent("before"));
    const fixRed = commit(root, "add signed fix red");
    expect(story(root, "red", "fix-1")).toMatchObject({ sha: fixRed, red: true, recorded: true });
    write(root, progress, source("before", "fixed"));
    commit(root, "implement the fix");

    git(root, "switch", "--quiet", "-c", "upstream", base);
    write(root, progress, source("after", "before"));
    const upstream = commit(root, "independent upstream change");
    publishFixtureMain(root, upstream);
    git(root, "switch", "--quiet", "feature");
    const merged = spawnSync("git", ["merge", "--no-commit", "--no-ff", upstream], { cwd: root, env: fixtureEnvironment() });
    expect(merged.status).toBe(1);
    expect(git(root, "diff", "--name-only", "--diff-filter=U")).toBe(progress);
    write(root, progress, source("after", "fixed"));
    commit(root, "integrate pinned main for the complete head");
    expect(story(root, "base", "--with-main", upstream)).toMatchObject({ replay_upstream: upstream });
    // The final overlay demands the incoming state before the original signed assertion can run.
    write(root, fixTest, fixTestContent("after"));
    write(root, headTest, testContent('import { progress } from "../src/progress.ts";', "runs the independent head case",
      'expect(progress.upstream).toBe("after")'));
    commit(root, "bind the upstream pin and independent head case");
    const ordinary = story(root, "tdd-check");
    expect(ordinary).toMatchObject({ status: "fail", problems: [
      `cannot integrate pinned main ${upstream} into replay revision ${fixParent}; resolve the replay conflict before proceeding`,
    ] });

    const entry = resolutionEntry(root, base, fixParent, upstream, fixRed);
    const snapshot = snapshotId(root, entry.resolvedTree, fixParent, upstream);
    write(root, `${reviews}/replay-resolutions.json`, `${JSON.stringify({ version: 1, upstream, fixes: [entry] })}\n`);
    git(root, "add", "--", `${reviews}/replay-resolutions.json`, `${reviews}/replay-resolution-files/0.txt`);
    git(root, "commit", "-s", "--quiet", "-m", "declare precise fixture replay resolution");
    const head = git(root, "rev-parse", "HEAD");
    rmSync(join(root, "reports", "story-evidence"), { recursive: true, force: true });

    const admitted = story(root, "tdd-check");
    const fixLogFile = join(root, reviews, "check-final-tests-on-fix-1-base.log");
    const checkedFix = existsSync(fixLogFile) ? JSON.parse(readFileSync(fixLogFile, "utf8").split("\n", 1)[0] ?? "") as unknown : null;
    const fixAssertion = {
      project, file: fixTest, test: "proves the signed fix behavior",
      source: { text: 'expect(progress.fix).toBe("fixed");', occurrence: 1, line: 5 },
    };
    expect({ admitted, checkedFix }).toMatchObject({
      admitted: {
        status: "pass", base, head, replay_upstream: upstream, problems: [],
        replayResolutions: [{ ...entry, upstream, snapshot, status: "admitted" }],
        red_commits: [
          { sha: phaseRed, resumed: false, evidence: { status: "red", assertions: [{ file: phaseTest, test: "proves the original phase behavior" }] } },
          { sha: fixRed, resumed: false, evidence: { status: "red", assertions: [fixAssertion] } },
        ],
        focused: {
          base: { resumed: false, evidence: { status: "red" }, selected: [{ project, file: phaseTest }] },
          fixes: [{ label: "fix-1", base: fixParent, resumed: false,
            evidence: { status: "red", assertions: [fixAssertion] }, selected: [{ project, file: fixTest }] }],
          head: { resumed: false, evidence: { status: "green" }, selected: expect.arrayContaining([phaseTest, fixTest, headTest].map((file) => ({ project, file }))) as unknown },
        },
      },
      checkedFix: { mode: "fix", revision: snapshot, overlay: head, evidence: { status: "red", assertions: [fixAssertion] } },
    });
    const final = admitted as { focused: { head: { selected: { project: string; file: string }[] } } };
    expect(final.focused.head.selected.map(({ file }) => file).sort()).toEqual([phaseTest, fixTest, headTest].sort());
    verifyColdCache(root);
    verifySetupCannotReplaceResolvedBytes(root, head, upstream, entry, snapshot);
    verifyAdmissionRefusals(root, base, head, upstream, entry);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}, 180_000);

function publishFixtureMain(root: string, upstream: string): void {
  const origin = join(root, ".git", "fixture-origin.git");
  git(root, "init", "--quiet", "--bare", origin);
  git(origin, "fetch", "--quiet", "--no-tags", root, upstream);
  git(origin, "update-ref", "refs/heads/main", upstream);
  git(root, "update-ref", "refs/remotes/origin/main", upstream);
  git(root, "remote", "add", "origin", origin);
}

function verifyColdCache(root: string): void {
  const cache = join(root, "reports", "story-evidence");
  expect(existsSync(cache)).toBe(false);
  const logs = [
    "check-red-phase.log", "check-red-fix-1.log", "check-final-tests-on-base.log",
    "check-final-tests-on-fix-1-base.log", "check-head.log",
  ];
  const entries = logs.map((name) => {
    const log = readFileSync(join(root, reviews, name), "utf8");
    const { input, evidence, selected } = JSON.parse(log.split("\n", 1)[0] ?? "") as {
      input: string; evidence: unknown; selected: unknown;
    };
    expect(input).toMatch(/^[a-f0-9]{64}$/);
    const filename = `${input}.json`;
    const content = JSON.stringify({ key: input, log: `${log}seeded cache sentinel\n`, evidence, selected });
    write(root, `reports/story-evidence/${filename}`, content);
    return { filename, content };
  });
  const result = story(root, "tdd-check");
  expect(result).toMatchObject({
    status: "pass",
    red_commits: [{ resumed: false }, { resumed: false }],
    focused: { base: { resumed: false }, fixes: [{ resumed: false }], head: { resumed: false } },
  });
  expect(readdirSync(cache).sort()).toEqual(entries.map(({ filename }) => filename).sort());
  for (const { filename, content } of entries) expect(readFileSync(join(cache, filename), "utf8")).toBe(content);
}

function verifyAdmissionRefusals(
  root: string, base: string, head: string, upstream: string, entry: ReturnType<typeof resolutionEntry>,
): void {
  const manifest = `${reviews}/replay-resolutions.json`;
  const content = readFileSync(join(root, manifest), "utf8");
  const checks: Record<string, unknown> = {};
  const origin = git(root, "remote", "get-url", "origin");
  git(origin, "update-ref", "refs/heads/main", base);
  checks.staleLiveMain = story(root, "tdd-check");
  git(origin, "update-ref", "refs/heads/main", upstream);

  git(root, "remote", "set-url", "origin", join(root, ".git"));
  checks.aliasedOrigin = story(root, "tdd-check");
  git(root, "remote", "set-url", "origin", origin);

  write(root, manifest, content.replace(/^{/, '{"version":1,'));
  git(root, "add", "--", manifest);
  git(root, "commit", "-s", "--quiet", "-m", "duplicate otherwise exact fixture declaration key");
  checks.duplicateKey = story(root, "tdd-check");
  git(root, "reset", "--hard", head);

  const scaffold = `${reviews}/scaffold.sha`;
  expect(git(root, "rev-list", "--parents", "-1", entry.producer)).toBe(`${entry.producer} ${entry.original}`);
  expect(git(root, "show", "-s", "--format=%(trailers:key=Signed-off-by,valueonly)", entry.producer))
    .toBe("Replay Fixture <replay-fixture@example.com>");
  write(root, scaffold, `${entry.original}\n`);
  git(root, "add", "--", scaffold);
  git(root, "commit", "-s", "--quiet", "-m", "give the exact conflict parent the prohibited scaffold role");
  checks.prohibitedScaffold = story(root, "tdd-check");
  git(root, "reset", "--hard", head);

  const unsigned = git(root, "commit-tree", `${entry.producer}^{tree}`, "-p", entry.original, "-m", "unsigned fix producer");
  declareFixtureProducer(root, head, upstream, entry, unsigned, entry.original);
  checks.unsignedProducer = story(root, "tdd-check");
  expect(checks).toMatchObject({
    staleLiveMain: { status: "fail", problems: ["replay resolutions must match the live origin main and exact source HEAD"] },
    aliasedOrigin: { status: "fail", problems: ["local replay origin must be a distinct bare repository"] },
    duplicateKey: { status: "fail", problems: ["replay resolutions require canonical UTF-8 JSON with no repeated keys"] },
    prohibitedScaffold: { status: "fail", problems: ["declared replay resolution does not target an eligible exact fix parent"] },
    unsignedProducer: { status: "fail", problems: ["declared replay resolution producer is missing its exact author sign-off"] },
  });
}

function declareFixtureProducer(
  root: string, head: string, upstream: string, entry: ReturnType<typeof resolutionEntry>, producer: string, original: string,
): void {
  const attached = git(root, "commit-tree", `${head}^{tree}`, "-p", head, "-p", producer, "-m", "attach exact fixture producer");
  git(root, "reset", "--hard", attached);
  const ledger = `${reviews}/red-commits`;
  const manifest = `${reviews}/replay-resolutions.json`;
  write(root, ledger, readFileSync(join(root, ledger), "utf8").replace(entry.producer, producer));
  write(root, manifest, `${JSON.stringify({ version: 1, upstream, fixes: [{ ...entry, producer, original }] })}\n`);
  git(root, "add", "--", ledger, manifest);
  git(root, "commit", "-s", "--quiet", "-m", "declare exact fixture producer");
}

function quoteSetupWord(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function verifySetupCannotReplaceResolvedBytes(
  root: string, head: string, upstream: string, entry: ReturnType<typeof resolutionEntry>, snapshot: string,
): void {
  const resolved = entry.replacements[0];
  if (resolved?.path !== progress) throw new Error("expected an exact fixture replacement");
  // Keep the worker's upstream guard and the same fix assertion red. Only the
  // admitted bytes change, so the existing structured test evidence can pass.
  const forged = source("after", "unreviewed-pending");
  const observed = execFileSync("git", ["hash-object", "--stdin"], { cwd: root, env: fixtureEnvironment(),
    encoding: "utf8", input: forged }).trim();
  expect(observed).not.toBe(resolved.blob);
  const marker = join(root, ".git", "resolved-bytes-setup-witness");
  const setup = [
    'ln -s "$OCELLE_EVIDENCE_MODULES" node_modules || exit "$?";',
    `if test "$(git rev-parse HEAD)" = ${quoteSetupWord(snapshot)}; then`,
    `test "$(git show -s --format=%P HEAD)" = ${quoteSetupWord(`${entry.original} ${upstream}`)} || exit 81;`,
    `test "$(git hash-object --no-filters -- ${quoteSetupWord(progress)})" = ${quoteSetupWord(resolved.blob)} || exit 82;`,
    `printf '%s\\n' ${quoteSetupWord(forged.trimEnd())} > ${quoteSetupWord(progress)} || exit 83;`,
    `git hash-object --no-filters -- ${quoteSetupWord(progress)} > ${quoteSetupWord(marker)} || exit 84;`,
    "fi",
  ].join(" ");
  const currentConfig = readFileSync(join(root, config), "utf8");
  write(root, config, currentConfig.replace(/^setup_command:.*$/m, () => `setup_command: "${setup}"`));
  git(root, "add", "--", config);
  git(root, "commit", "-s", "--quiet", "-m", "overwriting reviewed resolution only during projected fix setup");
  try {
    const report = story(root, "tdd-check");
    expect(readFileSync(marker, "utf8").trim()).toBe(observed);
    const log = readFileSync(join(root, reviews, "check-final-tests-on-fix-1-base.log"), "utf8");
    const fixLog = JSON.parse(log.split("\n", 1)[0] ?? "") as unknown;
    expect({ report, fixLog }).toMatchObject({
      report: {
        status: "fail",
        focused: { fixes: [{ label: "fix-1", base: entry.original, resumed: false, selected: [],
          evidence: { status: "invalid", assertions: [], problem: expect.stringMatching(/resolved.*src\/progress\.ts/i) as unknown } }],
          head: { resumed: false, evidence: { status: "green" } } },
      },
      fixLog: { mode: "fix", revision: snapshot, evidence: { status: "invalid", assertions: [] } },
    });
  } finally {
    git(root, "reset", "--hard", head);
  }
}
