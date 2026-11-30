// `release-step` (030 FR-020 to FR-025; research.md R-10; contracts/release-workflow.md § release-step): the release
// workflows' steps, with their logic in gates/lib/release-steps.ts. Subcommands `base`, `check-tag [--no-tag]`,
// `digest`, `dry-run` and `publish`; values arrive through the environment (`SHA`, `TAG`, `TARBALLS`, `SHA256_TOKENS`,
// `SHA256_STYLES`, `SHA256_ELEMENTS`), never pasted into a script, and the step outputs are appended to the file
// `GITHUB_OUTPUT` names. The publish job runs it without `pnpm install`, so it imports only Node built-ins and
// dependency-free gates/lib modules (gates/test/release-steps.test.ts). Every line here is the process boundary, run
// by gates/test/integration/release-step.test.ts.
import { appendFile, readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { main, parseArgs } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { base, checkTag, digest, dryRun, firstReleaseBasePath, publish, releasePackages } from "../lib/release-steps.ts";
import type { Clock, Command, Manifest, StepResult, Tarball } from "../lib/release-steps.ts";
import { runTool } from "../lib/spawn.ts";

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
const usage = "usage: release-step base | check-tag [--no-tag] | digest | dry-run | publish";

/** A command run in the root with the process environment. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
function command(name: string, root: string, io: Io): Command {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
  return async (args) => {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
    const run = await runTool(name, args, root, io.env);
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
    return { exitCode: run.exitCode ?? 2, stdout: run.stdout, stderr: run.stderr };
  };
}

/** The real clock. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "dry-run runs npm publish --dry-run for each package the registry does not have"
const clock: Clock = { now: () => Date.now(), sleep: (milliseconds) => new Promise((done) => setTimeout(done, milliseconds)) };

/** An environment value, or the cause it is missing. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
function required(io: Io, name: string): string {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  const value = io.env[name];
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  if (value === undefined || value === "") throw new Error(`the environment variable ${name} is not set`);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  return value;
}

/** The tarballs of the directory `TARBALLS` names, with their bytes. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
async function tarballs(dir: string): Promise<Tarball[]> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  const names = (await readdir(dir)).sort();
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  return Promise.all(names.map(async (file) => ({ file, bytes: await readFile(join(dir, file)) })));
}

/** The three package manifests of the root. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
async function manifests(root: string): Promise<Manifest[]> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
  return Promise.all(
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
    releasePackages.map(async (pkg) => {
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
      const json = JSON.parse(await readFile(join(root, "packages", pkg.dir, "package.json"), "utf8")) as { name?: unknown; version?: unknown };
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
      return { dir: pkg.dir, name: String(json.name), version: String(json.version) };
    }),
  );
}

/** Runs the subcommand and returns its result. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
async function step(args: readonly string[], root: string, io: Io): Promise<StepResult> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  const [name, ...rest] = args;
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  const extra = rest.filter((arg) => !(name === "check-tag" && arg === "--no-tag"));
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  if (extra.length > 0) throw new Error(`unknown argument ${String(extra[0])}; ${usage}`);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
  const git = command("git", root, io);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "dry-run runs npm publish --dry-run for each package the registry does not have"
  const npm = command("npm", root, io);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  switch (name) {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
    case "base":
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "base prints the first-release base on a history without a v* tag, and the parent once a v* tag is reachable from it"
      return base(required(io, "SHA"), await readFile(join(root, firstReleaseBasePath), "utf8").catch(() => ""), git);
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
    case "check-tag":
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "check-tag --no-tag says the tag comparison and the ancestor test are skipped, and fails naming origin/main when it does not resolve"
      return checkTag({ ...(rest.includes("--no-tag") ? {} : { tag: required(io, "TAG") }), sha: required(io, "SHA"), manifests: await manifests(root) }, git);
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
    case "digest":
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
      return digest(await tarballs(resolve(root, required(io, "TARBALLS"))));
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "dry-run runs npm publish --dry-run for each package the registry does not have"
    case "dry-run": {
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "dry-run runs npm publish --dry-run for each package the registry does not have"
      const dir = resolve(root, required(io, "TARBALLS"));
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "dry-run runs npm publish --dry-run for each package the registry does not have"
      return dryRun({ dir, files: await tarballs(dir) }, npm, clock);
    }
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "publish stops with digest-mismatch before any npm call when a tarball differs from its expected digest"
    case "publish": {
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "publish stops with digest-mismatch before any npm call when a tarball differs from its expected digest"
      const dir = resolve(root, required(io, "TARBALLS"));
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "publish stops with digest-mismatch before any npm call when a tarball differs from its expected digest"
      const expected = Object.fromEntries(releasePackages.map((pkg) => [pkg.output, io.env[pkg.env]]));
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "publish stops with digest-mismatch before any npm call when a tarball differs from its expected digest"
      return publish({ dir, files: await tarballs(dir), expected }, npm, clock);
    }
    default:
      // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
      throw new Error(name === undefined ? usage : `unknown subcommand ${name}; ${usage}`);
  }
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
export async function run(argv: readonly string[], io: Io): Promise<number> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  const { root, args } = parseArgs(argv, io.cwd);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  const result = await step(args, root, io);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  for (const line of result.lines) io.out(line);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "exits 2 for an unknown subcommand and for a missing environment value, naming it"
  for (const line of result.errors) io.err(line);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  const output = io.env.GITHUB_OUTPUT;
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  if (result.exit === 0 && output !== undefined && output !== "" && result.outputs.length > 0) {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
    await appendFile(output, result.outputs.map(([key, value]) => `${key}=${value}\n`).join(""));
  }
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
  return result.exit;
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/release-step.test.ts "digest writes the SHA-256 of each tarball to GITHUB_OUTPUT as sha256-tokens, sha256-styles and sha256-elements"
if (import.meta.main) await main(run);
