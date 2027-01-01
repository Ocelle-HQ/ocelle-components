import { execFileSync, spawnSync } from "node:child_process";
import { constants, cpSync, mkdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, sep } from "node:path";
import { afterEach, expect, it } from "vitest";
import { baseEnv, cleanUp, repo, tempDir } from "./workspace.ts";

const causalFixtureFile = "gates/test/fixtures/registry/gates.json";
const runnerFiles = [
  "gates/bin/story-evidence.ts", "gates/lib/story-cache.ts", "gates/lib/story-lineage.ts", "gates/lib/test-evidence.ts",
  "gates/lib/story-replay-resolution.ts",
  "gates/lib/story-selection.ts", "gates/lib/vitest-run.ts", "gates/lib/spawn.ts",
  ".specify/extensions/story/story-config.yml", ".specify/extensions/story/scripts/common.sh",
  ".specify/extensions/story/scripts/base.sh", ".specify/extensions/story/scripts/red.sh",
  ".specify/extensions/story/scripts/tdd-check.sh", "tooling/speckit/bin/redact-sandbox-paths.sh",
];

function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function write(root: string, file: string, content: string): void {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function commit(root: string, message: string): string {
  git(root, "add", "--all");
  git(root, "commit", "-s", "--quiet", "-m", message);
  return git(root, "rev-parse", "HEAD");
}

function copyFixtureDependencies(): string {
  const snapshot = tempDir("replay-setup-deps");
  const installed = realpathSync(join(repo, "node_modules"));
  const modules = join(snapshot, "node_modules");
  const outerCaches = new Set([".vite", ".vite-temp", ".vitest-cache"].map((name) => join(installed, name)));
  cpSync(installed, modules, {
    recursive: true,
    verbatimSymlinks: true,
    mode: constants.COPYFILE_FICLONE,
    filter: (path) => !outerCaches.has(path),
  });

  // The unused workspace aliases live outside node_modules. Keep their relative targets private as well.
  const packages = [
    ["elements", "packages/elements"], ["styles", "packages/styles"],
    ["tokens", "packages/tokens"], ["storybook", "storybook"],
  ] as const;
  for (const [, directory] of packages) {
    const metadata = join(directory, "package.json");
    write(snapshot, metadata, readFileSync(join(repo, metadata), "utf8"));
  }
  const aliases = packages.map(([name, directory]) => {
    const link = join(".pnpm", "node_modules", "@ocelle", name);
    const own = join(modules, link);
    return { target: realpathSync(own), expected: join(snapshot, directory), sameLink: readlinkSync(own) === readlinkSync(join(installed, link)) };
  });
  expect(aliases.map(({ target, expected, sameLink }) => target === expected && sameLink)).toEqual([true, true, true, true]);
  return modules;
}

afterEach(cleanUp);

it("isolates native dependency imports for cold HEAD and both causal setups", () => {
  const root = tempDir("replay-setup");
  git(root, "init", "--quiet");
  git(root, "config", "user.name", "Replay Setup Fixture");
  git(root, "config", "user.email", "replay-setup@example.com");
  git(root, "config", "commit.gpgsign", "false");
  for (const file of runnerFiles) cpSync(join(repo, file), join(root, file), { recursive: true });
  const dependencies = copyFixtureDependencies();
  symlinkSync(dependencies, join(root, "node_modules"), "dir");
  const fixtureVitest = realpathSync(createRequire(join(root, "package.json")).resolve("vitest/node"));
  const enclosingVitest = realpathSync(createRequire(join(repo, "package.json")).resolve("vitest/node"));
  expect(fixtureVitest.startsWith(dependencies + sep)).toBe(true);
  const fixtureFile = statSync(fixtureVitest);
  const enclosingFile = statSync(enclosingVitest);
  expect(fixtureFile.nlink).toBe(1);
  expect([fixtureFile.dev, fixtureFile.ino]).not.toEqual([enclosingFile.dev, enclosingFile.ino]);
  write(root, ".gitignore", "node_modules\n/reports/\n/specs/\n");
  write(root, "vitest.config.mjs", 'export default { test: { name: "fixture", include: ["test/**/*.test.ts"] } };\n');
  const observations = join(root, "reports/setup.jsonl");
  mkdirSync(dirname(observations), { recursive: true });
  write(root, "package.json", JSON.stringify({ type: "module", scripts: { "setup:offline": "node audit-setup.mjs" } }));
  write(root, "audit-setup.mjs", [
    'import { appendFileSync, readFileSync, symlinkSync } from "node:fs";',
    `symlinkSync(${JSON.stringify(dependencies)}, "node_modules", "dir");`,
    `const fixture = JSON.parse(readFileSync(${JSON.stringify(causalFixtureFile)}, "utf8"));`,
    'const answer = readFileSync("answer.ts", "utf8").trim();',
    'const importMethod = process.env.PNPM_CONFIG_PACKAGE_IMPORT_METHOD;',
    `appendFileSync(${JSON.stringify(observations)}, JSON.stringify({ answer, fixture: fixture.expected, importMethod }) + "\\n");`,
  ].join("\n"));
  write(root, "answer.ts", 'export const answer = "old";\n');
  write(root, causalFixtureFile, '{"expected":"old"}\n');
  const base = commit(root, "base with offline setup probe");
  const direct = "specs/001-native-setup";
  const causal = "specs/002-native-causal-setup";
  const testPaths = ":(glob)**/*.test.ts :(glob)**/test/**";
  const run = (mode: string, feature: string, ...args: string[]) => spawnSync(process.execPath, [
    join(root, "gates/bin/story-evidence.ts"), mode, feature, "1", "pnpm run setup:offline", testPaths, ...args,
  ], { cwd: root, encoding: "utf8", timeout: 60_000, env: { ...baseEnv(), PNPM_CONFIG_PACKAGE_IMPORT_METHOD: "hardlink" } });
  const readObservations = () => readFileSync(observations, "utf8").trim().split("\n")
    .map((line) => JSON.parse(line) as { answer: string; fixture: string; importMethod: string });

  write(root, `${direct}/reviews/phase-1/base.sha`, `${base}\n`);
  write(root, "test/answer.test.ts", [
    'import { expect, it } from "vitest";',
    'import { answer } from "../answer.ts";',
    'it("keeps the new answer in the normal worker environment", () => {',
    '  expect(process.env.PNPM_CONFIG_PACKAGE_IMPORT_METHOD).toBe("hardlink");',
    '  expect(answer).toBe("new");',
    '});',
  ].join("\n"));
  commit(root, "direct red");
  const red = run("red", direct, "phase");
  expect({ status: red.status, stderr: red.stderr }).toEqual({ status: 0, stderr: "" });
  expect(JSON.parse(red.stdout) as unknown).toMatchObject({ recorded: true, evidence: { status: "red" } });
  write(root, "answer.ts", 'export const answer = "new";\n');
  commit(root, "direct green");
  const head = run("check", direct);
  expect({ status: head.status, stderr: head.stderr }).toMatchObject({ status: 0 });
  expect(JSON.parse(head.stdout) as unknown).toMatchObject({ status: "pass", focused: { head: { resumed: false } } });
  const headSetup = readObservations().filter(({ answer }) => answer === 'export const answer = "new";');
  rmSync(observations);

  write(root, "test/registry.test.ts", [
    'import { readFileSync } from "node:fs";',
    'import { expect, it } from "vitest";',
    `const fixture = JSON.parse(readFileSync(new URL("../${causalFixtureFile}", import.meta.url), "utf8"));`,
    'it("reads the unchanged registry expectation", () => {',
    '  expect(fixture.expected).toBe("old");',
    '});',
  ].join("\n"));
  commit(root, "tracked registry consumer");
  write(root, causalFixtureFile, '{"expected":"new"}\n');
  const scope = `${causal}/reviews/phase-1/test-scope.txt`;
  write(root, scope, `shared-test-input phase ${causalFixtureFile}\ntest/registry.test.ts\n`);
  git(root, "add", "-f", "--", scope);
  commit(root, "isolated registry fixture red");
  const matched = run("red", causal, "phase");
  expect({ status: matched.status, stderr: matched.stderr }).toEqual({ status: 0, stderr: "" });
  expect(JSON.parse(matched.stdout) as unknown).toMatchObject({ recorded: true, evidence: { status: "red" } });
  expect({ head: headSetup, causal: readObservations() }).toEqual({
    head: [{ answer: 'export const answer = "new";', fixture: "old", importMethod: "copy" }],
    causal: [
      { answer: 'export const answer = "new";', fixture: "old", importMethod: "copy" },
      { answer: 'export const answer = "new";', fixture: "new", importMethod: "copy" },
    ],
  });
}, 95_000);
