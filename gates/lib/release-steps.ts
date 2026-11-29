// The release steps of the release workflows (030 FR-020 to FR-025; research.md R-02, R-10; contracts/
// release-workflow.md § release-step): `base`, `check-tag`, `digest`, `dry-run` and `publish`, with git, npm and the
// clock injected. Scaffold of 030 phase 3: the exported signatures, no behaviour yet; every step reports
// "not implemented" (exit 2). Imports only Node built-ins (the publish job runs it without `pnpm install`).

/** One of the three packages, in the publish order: its directory under packages/, its name, its output and its env. */
export interface ReleasePackage {
  readonly dir: string;
  readonly name: string;
  readonly output: string;
  readonly env: string;
}

/** The three packages in the publish order (FR-023). Scaffold: empty. */
export const releasePackages: readonly ReleasePackage[] = [];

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

/** A package's tarball in the tarballs directory, with the version its file name carries. */
export interface PackageTarball {
  readonly pkg: ReleasePackage;
  readonly file: string;
  readonly version: string;
  readonly bytes: Uint8Array;
}

/** What the registry says of `<name>@<version>`. */
type Visibility = { readonly state: "found" } | { readonly state: "absent" } | { readonly state: "error"; readonly detail: string };

/** The interval between registry retries: 30 seconds. */
export const retryInterval = 30_000;
/** The bound of the registry retries of one package: 10 minutes. */
export const retryBound = 600_000;
/** The first npm CLI version with trusted publishing. */
export const minimumNpm = "11.5.1";
/** The file holding the first release's mutation base. */
export const firstReleaseBasePath = "gates/release/first-release-base";

/** Scaffold: the arguments are not read yet. */
function unread(...values: readonly unknown[]): number {
  return values.length;
}

const notImplemented: StepResult = { exit: 2, lines: [], errors: ["not implemented"], outputs: [] };

export function base(sha: string, firstReleaseBase: string, git: Command): Promise<StepResult> {
  unread(sha, firstReleaseBase, git);
  return Promise.resolve(notImplemented);
}

export function checkTag(input: { readonly tag?: string; readonly sha: string; readonly manifests: readonly Manifest[] }, git: Command): Promise<StepResult> {
  unread(input, git);
  return Promise.resolve(notImplemented);
}

export function packageTarballs(files: readonly Tarball[]): PackageTarball[] | string {
  unread(files);
  return "not implemented";
}

export function sha256(bytes: Uint8Array): string {
  unread(bytes);
  return "";
}

export function digest(files: readonly Tarball[]): StepResult {
  unread(files);
  return notImplemented;
}

export function classifyView(result: CommandResult, version: string): Visibility {
  unread(result, version);
  return { state: "error", detail: "not implemented" };
}

export function dryRun(input: { readonly dir: string; readonly files: readonly Tarball[] }, npm: Command, clock: Clock): Promise<StepResult> {
  unread(input, npm, clock);
  return Promise.resolve(notImplemented);
}

export function atLeast(version: string, minimum: string): boolean {
  unread(version, minimum);
  return false;
}

export function publish(
  input: { readonly dir: string; readonly files: readonly Tarball[]; readonly expected: Readonly<Record<string, string | undefined>> },
  npm: Command,
  clock: Clock,
): Promise<StepResult> {
  unread(input, npm, clock);
  return Promise.resolve(notImplemented);
}
