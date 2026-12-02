// The release steps of the release workflows (030 FR-020 to FR-025; research.md R-02, R-10; contracts/
// release-workflow.md § release-step): `base` (the mutation base of the release run), `check-tag` (the tag against the
// shared version and the commit against origin/main, or with no tag only the shared version and that origin/main
// resolves), `digest` (the SHA-256 of each packed tarball, as step outputs), `dry-run` (the publish dry run of each
// package not yet on the registry) and `publish` (the verified tarballs, in the fixed order, each skipped when the
// registry already has it). Git, npm and the clock are injected; tested in process (gates/test/release-steps.test.ts).
// The publish job runs this module without `pnpm install` (a sparse checkout of `.node-version` and `gates/`), so it
// imports only Node built-ins (and no gates/lib module), which gates/test/release-steps.test.ts asserts.
import { createHash } from "node:crypto";
import { join } from "node:path";

/** One of the three packages, in the publish order: its directory under packages/, its name, its output and its env. */
export interface ReleasePackage {
  readonly dir: string;
  readonly name: string;
  readonly output: string;
  readonly env: string;
}

/** The three packages in the publish order (FR-023): tokens, then styles, then elements. */
export const releasePackages: readonly ReleasePackage[] = [
  { dir: "tokens", name: "@ocelle/tokens", output: "sha256-tokens", env: "SHA256_TOKENS" },
  { dir: "styles", name: "@ocelle/styles", output: "sha256-styles", env: "SHA256_STYLES" },
  { dir: "elements", name: "@ocelle/elements", output: "sha256-elements", env: "SHA256_ELEMENTS" },
];

/** What a git or npm call returned. */
export interface CommandResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

/** Runs git or npm with these arguments. */
export type Command = (args: readonly string[]) => Promise<CommandResult>;

/** The clock of the registry retries: the time in milliseconds, and a wait. */
export interface Clock {
  readonly now: () => number;
  readonly sleep: (milliseconds: number) => Promise<void>;
}

/** The outcome of a step: exit 0, 1 or 2, the lines for stdout and stderr, and the step outputs (`key=value`). */
export interface StepResult {
  readonly exit: 0 | 1 | 2;
  readonly lines: readonly string[];
  readonly errors: readonly string[];
  readonly outputs: readonly (readonly [string, string])[];
}

/** A tarball as found in the tarballs directory: its file name and its bytes. */
export interface Tarball {
  readonly file: string;
  readonly bytes: Uint8Array;
}

/** A package's manifest as `check-tag` reads it. */
export interface Manifest {
  readonly dir: string;
  readonly name: string;
  readonly version: string;
}

/** The interval between registry retries: 30 seconds (FR-025, edge case "Registry outage"). */
export const retryInterval = 30_000;
/** The bound of the registry retries of one package: 10 minutes. */
export const retryBound = 600_000;
/** The first npm CLI version with trusted publishing (research.md R-01, R-02). */
export const minimumNpm = "11.5.1";
/** The file holding the first release's mutation base (data-model.md § First-release base). */
export const firstReleaseBasePath = "gates/release/first-release-base";

const fullSha = /^[0-9a-f]{40}$/;

function cannotRun(cause: string): StepResult {
  return { exit: 2, lines: [], errors: [cause], outputs: [] };
}

function failed(lines: readonly string[]): StepResult {
  return { exit: 1, lines, errors: [], outputs: [] };
}

/** The first line of a command's output, for a message: its stderr, else its stdout, at most 200 characters. */
function detail(result: CommandResult): string {
  const source = result.stderr.trim() === "" ? result.stdout : result.stderr;
  // A split gives at least one item.
  const [text] = source.trim().split(/\r?\n/) as [string, ...string[]];
  return text === "" ? `exit ${String(result.exitCode)}` : `exit ${String(result.exitCode)}: ${text.slice(0, 200)}`;
}

/**
 * `release-step base`: the mutation base of the release run (operator decision PLAN-FRESH-3-001 (a)). When a `v*` tag
 * is reachable from the tagged commit's parent, the parent itself (the range is the pre-tag pull request's commit);
 * otherwise the full SHA held by gates/release/first-release-base (the first release).
 */
export async function base(sha: string, firstReleaseBase: string, git: Command): Promise<StepResult> {
  const parent = await git(["rev-parse", "--verify", `${sha}^`]);
  if (parent.exitCode !== 0) return cannotRun(`base: ${sha} has no parent commit (${detail(parent)})`);
  const parentSha = parent.stdout.trim();
  const tags = await git(["tag", "--merged", parentSha, "--list", "v*"]);
  if (tags.exitCode !== 0) return cannotRun(`base: cannot list the v* tags reachable from ${parentSha} (${detail(tags)})`);
  const reachable = tags.stdout.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "");
  if (reachable.length > 0) {
    return { exit: 0, lines: [`base: ${parentSha}, the parent of ${sha} (v* tags reachable from it: ${reachable.join(", ")})`], errors: [], outputs: [["base", parentSha]] };
  }
  const first = firstReleaseBase.trim();
  if (!fullSha.test(first)) return cannotRun(`base: ${firstReleaseBasePath} does not hold one full commit SHA`);
  const known = await git(["rev-parse", "--verify", `${first}^{commit}`]);
  if (known.exitCode !== 0) return cannotRun(`base: ${first} of ${firstReleaseBasePath} is not a commit of this checkout (${detail(known)})`);
  return { exit: 0, lines: [`base: ${first}, from ${firstReleaseBasePath} (no v* tag is reachable from ${parentSha})`], errors: [], outputs: [["base", first]] };
}

/**
 * `release-step check-tag`: the three packages share one version; with a tag (release.yml), the tag is `v<version>`
 * and the commit is an ancestor of origin/main; with no tag (`--no-tag`, release-dry-run.yml), origin/main resolves,
 * and the tag comparison and the ancestor test are skipped, which it says.
 */
export async function checkTag(input: { readonly tag?: string; readonly sha: string; readonly manifests: readonly Manifest[] }, git: Command): Promise<StepResult> {
  const [first] = input.manifests;
  if (first === undefined) return cannotRun("check-tag: no package manifest");
  const lines = input.manifests
    .filter((manifest) => manifest.version !== first.version)
    .map((manifest) => `check-tag: version-mismatch: ${manifest.name} has version ${manifest.version}, ${first.name} ${first.version}`);
  if (input.tag === undefined) {
    const main = await git(["rev-parse", "--verify", "--quiet", "origin/main^{commit}"]);
    if (main.exitCode !== 0) lines.push("check-tag: no-origin-main: origin/main does not resolve in this checkout (check out with fetch-depth: 0)");
    if (lines.length > 0) return failed(lines);
    return { exit: 0, lines: [`check-tag: no tag given: the tag comparison and the ancestor test are skipped; the three packages share version ${first.version} and origin/main resolves`], errors: [], outputs: [] };
  }
  if (lines.length === 0 && input.tag !== `v${first.version}`) lines.push(`check-tag: tag-mismatch: the tag ${input.tag} is not v${first.version}, the version of the three packages`);
  const ancestor = await git(["merge-base", "--is-ancestor", input.sha, "origin/main"]);
  if (ancestor.exitCode === 1) lines.push(`check-tag: not-on-main: ${input.sha} is not an ancestor of origin/main`);
  else if (ancestor.exitCode !== 0) return cannotRun(`check-tag: cannot test whether ${input.sha} is an ancestor of origin/main (${detail(ancestor)})`);
  if (lines.length > 0) return failed(lines);
  return { exit: 0, lines: [`check-tag: ${input.tag} is the version of the three packages, and ${input.sha} is on origin/main`], errors: [], outputs: [] };
}

/** A package's tarball in the tarballs directory, with the version its file name carries. */
export interface PackageTarball {
  readonly pkg: ReleasePackage;
  readonly file: string;
  readonly version: string;
  readonly bytes: Uint8Array;
}

/**
 * The tarball of each package, in the publish order, as `pnpm pack` names them (`ocelle-<dir>-<version>.tgz`); or the
 * cause when a package has none or more than one, or a `.tgz` file belongs to none.
 */
export function packageTarballs(files: readonly Tarball[]): PackageTarball[] | string {
  const tgz = files.filter((file) => file.file.endsWith(".tgz"));
  const out: PackageTarball[] = [];
  for (const pkg of releasePackages) {
    const pattern = new RegExp(`^ocelle-${pkg.dir}-(\\d[^/]*)\\.tgz$`);
    const own = tgz.filter((file) => pattern.test(file.file));
    if (own.length !== 1) return `${String(own.length)} tarballs of ${pkg.name} (expected one ocelle-${pkg.dir}-<version>.tgz)`;
    const [tarball] = own as [Tarball];
    out.push({ pkg, file: tarball.file, version: String(pattern.exec(tarball.file)?.[1]), bytes: tarball.bytes });
  }
  const stray = tgz.find((file) => !out.some((own) => own.file === file.file));
  return stray === undefined ? out : `the tarball ${stray.file} belongs to none of the three packages`;
}

/** The SHA-256 of bytes, in hex. */
export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** `release-step digest`: the SHA-256 of each tarball, as the outputs `sha256-tokens`, `sha256-styles`, `sha256-elements`. */
export function digest(files: readonly Tarball[]): StepResult {
  const tarballs = packageTarballs(files);
  if (typeof tarballs === "string") return cannotRun(`digest: ${tarballs}`);
  const outputs = tarballs.map(({ pkg, bytes }) => [pkg.output, sha256(bytes)] as const);
  return { exit: 0, lines: tarballs.map(({ pkg, file, bytes }) => `${pkg.output}: ${sha256(bytes)} (${file})`), errors: [], outputs };
}

/** What the registry says of `<name>@<version>`: there, not there, or the error it could not be asked past. */
type Visibility = { readonly state: "found" } | { readonly state: "absent" } | { readonly state: "error"; readonly detail: string };

/**
 * One `npm view <name>@<v> version --json`: the version found; `E404`, or no output with exit 0 (a package that exists
 * without that version), means not there; anything else is an error.
 */
export function classifyView(result: CommandResult, version: string): Visibility {
  if (result.exitCode !== 0) return /\bE404\b/.test(`${result.stdout}\n${result.stderr}`) ? { state: "absent" } : { state: "error", detail: detail(result) };
  const text = result.stdout.trim();
  if (text === "") return { state: "absent" };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { state: "error", detail: `npm view printed no JSON: ${text.slice(0, 200)}` };
  }
  const versions = Array.isArray(value) ? value : [value];
  return versions.includes(version) ? { state: "found" } : { state: "error", detail: `npm view printed ${text.slice(0, 200)}, not ${version}` };
}

/** Asks the registry for `<name>@<version>`, retrying an error every 30 s until 10 minutes after `start`. */
async function view(name: string, version: string, start: number, npm: Command, clock: Clock): Promise<Visibility> {
  for (;;) {
    const seen = classifyView(await npm(["view", `${name}@${version}`, "version", "--json"]), version);
    if (seen.state !== "error" || clock.now() - start >= retryBound) return seen;
    await clock.sleep(retryInterval);
  }
}

function unreachable(step: string, label: string, seen: { readonly detail: string }): string {
  return `${step}: registry-unreachable: ${label}: npm view failed for 10 minutes (${seen.detail})`;
}

/**
 * `release-step dry-run` (operator decision PLAN-FRESH-2-001 (a)): for each tarball in the publish order, a package the
 * registry does not have gets `npm publish <tgz> --dry-run`; one it has is reported as already published, dry run
 * skipped, and nothing runs for it; a registry error is retried as in `publish`, then fails naming the package.
 */
export async function dryRun(input: { readonly dir: string; readonly files: readonly Tarball[] }, npm: Command, clock: Clock): Promise<StepResult> {
  const tarballs = packageTarballs(input.files);
  if (typeof tarballs === "string") return cannotRun(`dry-run: ${tarballs}`);
  const lines: string[] = [];
  for (const { pkg, file, version } of tarballs) {
    const label = `${pkg.name}@${version}`;
    const seen = await view(pkg.name, version, clock.now(), npm, clock);
    if (seen.state === "error") return failed([...lines, unreachable("dry-run", label, seen)]);
    if (seen.state === "found") {
      lines.push(`${label}: already published, dry run skipped`);
      continue;
    }
    const run = await npm(["publish", join(input.dir, file), "--dry-run"]);
    if (run.exitCode !== 0) return failed([...lines, `dry-run: dry-run-failed: ${label}: npm publish --dry-run failed (${detail(run)})`]);
    lines.push(`${label}: dry run passed`);
  }
  return { exit: 0, lines, errors: [], outputs: [] };
}

/** A version's numeric parts, or undefined when it is not `<major>.<minor>.<patch>`. */
function versionParts(version: string): [number, number, number] | undefined {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  return match === null ? undefined : [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Whether npm version `version` is at least `minimum` (both `<major>.<minor>.<patch>`). */
export function atLeast(version: string, minimum: string): boolean {
  const have = versionParts(version);
  const need = versionParts(minimum);
  if (have === undefined || need === undefined) return false;
  for (const index of [0, 1, 2] as const) {
    if (have[index] === need[index]) continue;
    // Stryker disable next-line EqualityOperator: equivalent, the parts differ here, so > and >= agree
    return have[index] > need[index];
  }
  return true;
}

/**
 * `release-step publish` (FR-023 to FR-025): first each tarball's SHA-256 against the digest `prepare` packed
 * (`digest-mismatch`: nothing is published), then npm at least 11.5.1, then for tokens, styles and elements in that
 * order: on the registry already, skipped and reported; not there (`E404`), `npm publish <tgz> --access public
 * --provenance`; a registry error retried every 30 s for at most 10 minutes; a failed publish re-checked with npm view
 * before any retry (visible: reported and skipped). A failure stops before the next package. Never unpublish,
 * deprecate or dist-tag.
 */
export async function publish(
  input: { readonly dir: string; readonly files: readonly Tarball[]; readonly expected: Readonly<Record<string, string | undefined>> },
  npm: Command,
  clock: Clock,
): Promise<StepResult> {
  const tarballs = packageTarballs(input.files);
  if (typeof tarballs === "string") return cannotRun(`publish: ${tarballs}`);
  // Stryker disable next-line StringLiteral: equivalent, a missing digest reads as text no 64-hex pattern matches, whatever that text is
  const missing = releasePackages.filter((pkg) => !/^[0-9a-f]{64}$/.test(input.expected[pkg.output] ?? ""));
  if (missing.length > 0) return cannotRun(`publish: no expected digest for ${missing.map((pkg) => pkg.output).join(", ")} (from needs.prepare.outputs)`);
  const mismatches = tarballs
    .filter(({ pkg, bytes }) => sha256(bytes) !== input.expected[pkg.output])
    .map(({ pkg, file, bytes }) => `publish: digest-mismatch: ${pkg.name}: ${file} has SHA-256 ${sha256(bytes)}, prepare packed ${String(input.expected[pkg.output])}; nothing published`);
  if (mismatches.length > 0) return failed(mismatches);
  const npmVersion = await npm(["--version"]);
  if (npmVersion.exitCode !== 0) return cannotRun(`publish: cannot run npm --version (${detail(npmVersion)})`);
  const have = npmVersion.stdout.trim();
  if (!atLeast(have, minimumNpm)) return failed([`publish: npm-too-old: npm ${have} is older than ${minimumNpm}, the first version with trusted publishing; nothing published`]);
  const lines: string[] = [];
  for (const { pkg, file, version } of tarballs) {
    const label = `${pkg.name}@${version}`;
    const start = clock.now();
    let failure: string | undefined;
    for (;;) {
      const seen = await view(pkg.name, version, start, npm, clock);
      if (seen.state === "error") return failed([...lines, unreachable("publish", label, seen)]);
      if (seen.state === "found") {
        lines.push(failure === undefined ? `${label}: already published, skipped` : `${label}: on the registry after a failed publish (${failure}), skipped`);
        break;
      }
      if (failure !== undefined) {
        if (clock.now() - start >= retryBound) return failed([...lines, `publish: publish-failed: ${label}: npm publish failed for 10 minutes (${failure})`]);
        await clock.sleep(retryInterval);
      }
      const run = await npm(["publish", join(input.dir, file), "--access", "public", "--provenance"]);
      if (run.exitCode === 0) {
        lines.push(`${label}: published`);
        break;
      }
      failure = detail(run);
    }
  }
  return { exit: 0, lines, errors: [], outputs: [] };
}
