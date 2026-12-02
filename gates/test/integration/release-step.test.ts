import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { baseEnv, cleanUp, runGate, tempDir } from "./workspace.ts";
import type { Ran } from "./workspace.ts";

// 030 US3 (T040; research.md R-10; contracts/release-workflow.md § release-step): gates/bin/release-step.ts as a script,
// from another working directory, on temporary git repositories and tarball directories, with values passed through
// the environment and the step outputs appended to the file GITHUB_OUTPUT names. npm is a fake on PATH that answers
// `npm view` with E404 and records every call, so no test reaches a registry.
const timeout = 60_000;

function git(dir: string, args: readonly string[]): string {
  return execFileSync("git", ["-c", "commit.gpgsign=false", "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd: dir, env: baseEnv(), encoding: "utf8" }).trim();
}

function write(root: string, path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

/** A git repository with three commits; the first-release base names the first. */
function history(): { readonly root: string; readonly commits: readonly string[] } {
  const root = tempDir("release-step");
  git(root, ["init", "-q", "-b", "main"]);
  const commits: string[] = [];
  for (const name of ["one", "two", "three"]) {
    write(root, `${name}.txt`, `${name}\n`);
    git(root, ["add", "."]);
    git(root, ["commit", "-q", "-m", name]);
    commits.push(git(root, ["rev-parse", "HEAD"]));
  }
  write(root, "gates/release/first-release-base", `${String(commits[0])}\n`);
  for (const pkg of ["tokens", "styles", "elements"]) write(root, `packages/${pkg}/package.json`, JSON.stringify({ name: `@ocelle/${pkg}`, version: "1.0.0" }));
  return { root, commits };
}

/** A directory holding a fake `npm` that records its arguments in calls.txt and answers `view` with E404. */
function fakeNpm(): { readonly bin: string; readonly calls: () => string[] } {
  const bin = tempDir("npm");
  const log = join(bin, "calls.txt");
  writeFileSync(log, "");
  writeFileSync(
    join(bin, "npm"),
    `#!/usr/bin/env node\nconst { appendFileSync } = require("node:fs");\nconst args = process.argv.slice(2);\nappendFileSync(${JSON.stringify(log)}, args.join(" ") + "\\n");\nif (args[0] === "view") { process.stderr.write("npm error code E404\\n"); process.exit(1); }\nif (args[0] === "--version") process.stdout.write("11.6.2\\n");\n`,
  );
  chmodSync(join(bin, "npm"), 0o755);
  return { bin, calls: () => readFileSync(log, "utf8").split("\n").filter((line) => line !== "") };
}

/** A directory with the three tarballs pnpm pack would name. */
function tarballs(): string {
  const dir = tempDir("tarballs");
  for (const pkg of ["tokens", "styles", "elements"]) writeFileSync(join(dir, `ocelle-${pkg}-1.0.0.tgz`), `${pkg} bytes`);
  return dir;
}

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

function step(args: readonly string[], env: Record<string, string>, root?: string): Promise<Ran> {
  return runGate("gates/bin/release-step.ts", [...(root === undefined ? [] : ["--root", root]), ...args], { cwd: tempDir("cwd"), env: { ...baseEnv(), ...env } });
}

afterEach(cleanUp);

describe("gates/bin/release-step.ts (030 US3)", () => {
  it(
    "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements",
    async () => {
      const output = join(tempDir("output"), "github-output");
      writeFileSync(output, "");
      const ran = await step(["digest"], { TARBALLS: tarballs(), GITHUB_OUTPUT: output });
      expect({ code: ran.code, stderr: ran.stderr, output: readFileSync(output, "utf8") }).toEqual({
        code: 0,
        stderr: [],
        output: `sha256-tokens=${sha256("tokens bytes")}\nsha256-styles=${sha256("styles bytes")}\nsha256-elements=${sha256("elements bytes")}\n`,
      });
    },
    timeout,
  );

  it(
    "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it",
    async () => {
      const { root, commits } = history();
      const [one, two, three] = commits as [string, string, string];
      const output = join(tempDir("output"), "github-output");
      writeFileSync(output, "");
      const first = await step(["base"], { SHA: three, GITHUB_OUTPUT: output }, root);
      git(root, ["tag", "v0.1.0", one]);
      const tagged = await step(["base"], { SHA: three, GITHUB_OUTPUT: output }, root);
      expect({ first: [first.code, first.stdout], tagged: [tagged.code, tagged.stdout], output: readFileSync(output, "utf8") }).toEqual({
        first: [0, [`base: ${one}, from gates/release/first-release-base (no v* tag is reachable from ${two})`]],
        tagged: [0, [`base: ${two}, the parent of ${three} (v* tags reachable from it: v0.1.0)`]],
        output: `base=${one}\nbase=${two}\n`,
      });
    },
    timeout,
  );

  it(
    "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve",
    async () => {
      const { root, commits } = history();
      const sha = String(commits[2]);
      const missing = await step(["check-tag", "--no-tag"], { SHA: sha }, root);
      git(root, ["update-ref", "refs/remotes/origin/main", sha]);
      const resolves = await step(["check-tag", "--no-tag"], { SHA: sha }, root);
      const tagged = await step(["check-tag"], { SHA: sha, TAG: "v1.0.0" }, root);
      expect({ missing: [missing.code, missing.stdout], resolves: [resolves.code, resolves.stdout], tagged: [tagged.code, tagged.stdout] }).toEqual({
        missing: [1, ["check-tag: no-origin-main: origin/main does not resolve in this checkout (check out with fetch-depth: 0)"]],
        resolves: [0, ["check-tag: no tag given: the tag comparison and the ancestor test are skipped; the three packages share version 1.0.0 and origin/main resolves"]],
        tagged: [0, [`check-tag: v1.0.0 is the version of the three packages, and ${sha} is on origin/main`]],
      });
    },
    timeout,
  );

  it(
    "dry-run runs npm publish --dry-run for each package the registry does not have",
    async () => {
      const npm = fakeNpm();
      const dir = tarballs();
      const ran = await step(["dry-run"], { TARBALLS: dir, PATH: `${npm.bin}:${String(process.env.PATH)}` });
      expect({ code: ran.code, stdout: ran.stdout, calls: npm.calls() }).toEqual({
        code: 0,
        stdout: ["@ocelle/tokens@1.0.0: dry run passed", "@ocelle/styles@1.0.0: dry run passed", "@ocelle/elements@1.0.0: dry run passed"],
        calls: ["tokens", "styles", "elements"].flatMap((pkg) => [`view @ocelle/${pkg}@1.0.0 version --json`, `publish ${join(dir, `ocelle-${pkg}-1.0.0.tgz`)} --dry-run`]),
      });
    },
    timeout,
  );

  it(
    "publish stops with digest-mismatch before any npm call when a tarball differs from its expected digest",
    async () => {
      const npm = fakeNpm();
      const env = { TARBALLS: tarballs(), PATH: `${npm.bin}:${String(process.env.PATH)}`, SHA256_TOKENS: sha256("tokens bytes"), SHA256_STYLES: sha256("other bytes"), SHA256_ELEMENTS: sha256("elements bytes") };
      const ran = await step(["publish"], env);
      expect({ code: ran.code, stdout: ran.stdout, calls: npm.calls() }).toEqual({
        code: 1,
        stdout: [`publish: digest-mismatch: @ocelle/styles: ocelle-styles-1.0.0.tgz has SHA-256 ${sha256("styles bytes")}, prepare packed ${sha256("other bytes")}; nothing published`],
        calls: [],
      });
    },
    timeout,
  );

  it(
    "exits 2 for an unknown subcommand and for a missing environment value, naming it",
    async () => {
      const unknown = await step(["unpublish"], {});
      const missing = await step(["digest"], { TARBALLS: "" });
      expect({ unknown: [unknown.code, unknown.stderr], missing: [missing.code, missing.stderr] }).toEqual({
        unknown: [2, ["could not run: unknown subcommand unpublish; usage: release-step base | check-tag [--no-tag] | digest | dry-run | publish"]],
        missing: [2, ["could not run: the environment variable TARBALLS is not set"]],
      });
    },
    timeout,
  );
});
