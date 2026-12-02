// The install check (030 FR-030 to FR-034; research.md R-05, R-11, R-12; contracts/install-check.md): the options; the
// child environment, built from an allow list; the visibility retry (30 s interval, the bound of --timeout); the install
// in a fresh `{"private": true}` project with `--ignore-scripts`; every declared entry point resolved against the
// installed files (R-05); `@ocelle/tokens` imported in Node; the page the browser adapter loads and its findings; the
// signature audit's reading and the SLSA provenance decode and compare; the peer step; and `--rehearse`, which judges
// six cases on gates/release/provenance-reference.json. Child processes, the browser, the verifier and the clock are
// injected (the process boundary is gates/bin/install-check.ts); tested in process by gates/test/install-check.test.ts.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { plural } from "./findings.ts";
import { entryPoints, patternMatch } from "./pack-contents.ts";
import { classifyView, packageTarballs, retryInterval } from "./release-steps.ts";
import type { Clock, CommandResult } from "./release-steps.ts";

export type { Clock, CommandResult } from "./release-steps.ts";

/** The rules of the install check's findings (contracts/install-check.md § Output). */
export type InstallRule =
  | "not-visible"
  | "install-failed"
  | "entry-point-unresolved"
  | "import-failed"
  | "element-undefined"
  | "csp-violation"
  | "network-request"
  | "peer-unresolved"
  | "signature-invalid"
  | "attestation-missing"
  | "repository-mismatch"
  | "commit-mismatch"
  | "workflow-mismatch"
  | "ref-mismatch";

/** What a provenance attestation must name: the source repository (`owner/repo`), commit, workflow path and ref. */
export interface Expected {
  readonly repository: string;
  readonly commit: string;
  readonly workflow: string;
  readonly ref: string;
}

/** gates/release/provenance-reference.json (data-model.md § Provenance reference). */
export interface Reference {
  readonly withProvenance: { readonly name: string; readonly version: string } & Expected;
  readonly withoutProvenance: { readonly name: string; readonly version: string };
}

/** The parsed command line: registry mode, `--from-tarballs` or `--rehearse`; the bound in milliseconds. */
export type Options =
  | { readonly mode: "registry"; readonly version: string; readonly expected: Expected; readonly registry: string; readonly timeout: number }
  | { readonly mode: "tarballs"; readonly dir: string; readonly registry: string; readonly timeout: number }
  | { readonly mode: "rehearse"; readonly registry: string; readonly timeout: number };

/** The files of the child environment, all in the check's temporary directory. */
export interface Dirs {
  readonly home: string;
  readonly userconfig: string;
  readonly globalconfig: string;
  readonly cache: string;
}

/** The registry's answer for a version's attestations: the HTTP status and the body. */
export interface AttestationAnswer {
  readonly status: number;
  readonly body: string;
}

/** The signature and provenance adapter (research.md R-11): `npm audit signatures --json` and the attestations endpoint. */
export interface Verifier {
  readonly audit: (project: string, env: Readonly<Record<string, string>>) => Promise<CommandResult>;
  readonly attestations: (name: string, version: string) => Promise<AttestationAnswer>;
}

/** One CSP violation the page reported: the directive, the blocked resource and the file it came from. */
export interface Violation {
  readonly directive: string;
  readonly blocked: string;
  readonly source: string;
}

/** What the browser load saw: whether ocelle-button is defined, the CSP violations and the requests off the origin. */
export interface BrowserReport {
  readonly defined: boolean;
  readonly violations: readonly Violation[];
  readonly requests: readonly string[];
}

/** The ports of the check: child processes, the browser, the verifier and the clock. */
export interface Ports {
  readonly run: (command: "npm" | "node", args: readonly string[], cwd: string, env: Readonly<Record<string, string>>) => Promise<CommandResult>;
  /** Loads the page of `pageHtml(assets)` with `root` (a node_modules directory) served under the strict CSP. */
  readonly browser: (root: string, assets: readonly string[]) => Promise<BrowserReport>;
  readonly verifier: Verifier;
  readonly clock: Clock;
}

/** The outcome of a run: exit 0, 1 or 2, the lines for stdout and the lines for stderr. */
export interface CheckResult {
  readonly exit: 0 | 1 | 2;
  readonly lines: readonly string[];
  readonly errors: readonly string[];
}

const gate = "install-check";

/** The three packages, in install order. */
const tokens = "@ocelle/tokens";
const styles = "@ocelle/styles";
const elements = "@ocelle/elements";
const ocellePackages = [tokens, styles, elements];

/** The default registry, workflow and bound (contracts/install-check.md § Option). */
const defaultRegistry = "https://registry.npmjs.org/";
const defaultWorkflow = ".github/workflows/release.yml";
const defaultTimeout = 600;

/** The npm options of every install: no lifecycle script, no audit or funding request, no update check. */
const installFlags = ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--no-update-notifier"];

/** The SLSA provenance predicate npm publishes (research.md R-11). */
const provenanceType = "https://slsa.dev/provenance/v1";

/** The exports the page loads: the token and base stylesheets and the browser build (FR-030). */
const pageAssets: readonly (readonly [string, string])[] = [
  [tokens, "./tokens.css"],
  [styles, "./base.css"],
  [elements, "./browser.js"],
];

/** The parent variables a child may receive, when the parent has them (research.md R-11). */
const passed = ["PATH", "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "http_proxy", "https_proxy", "no_proxy", "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE"];

/** One finding line: `<package>[@<version>]: install-check: <rule>: <message>`. */
export function finding(name: string, version: string | undefined, rule: InstallRule, message: string): string {
  return `${name}${version === undefined ? "" : `@${version}`}: ${gate}: ${rule}: ${message}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The text of `value` when it is a non-empty string. */
function text(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

/** The parsed command line (contracts/install-check.md § Option); throws naming a missing or unknown option. */
export function parseOptions(args: readonly string[]): Options {
  const values = new Map<string, string>();
  let rehearsing = false;
  const takes = ["--version", "--repository", "--commit", "--workflow", "--ref", "--registry", "--from-tarballs", "--timeout"];
  for (let i = 0; i < args.length; i += 1) {
    const arg = String(args[i]);
    if (arg === "--rehearse") {
      rehearsing = true;
      continue;
    }
    if (!takes.includes(arg)) throw new Error(`unknown option ${arg}`);
    const value = args[i + 1];
    if (value === undefined || value === "" || value.startsWith("--")) throw new Error(`${arg} needs a value`);
    values.set(arg, value);
    i += 1;
  }
  const seconds = values.get("--timeout") ?? String(defaultTimeout);
  if (!/^\d+$/.test(seconds)) throw new Error("--timeout needs a whole number of seconds");
  const timeout = Number(seconds) * 1000;
  const given = values.get("--registry") ?? defaultRegistry;
  const registry = given.endsWith("/") ? given : `${given}/`;
  if (rehearsing) return { mode: "rehearse", registry, timeout };
  const dir = values.get("--from-tarballs");
  if (dir !== undefined) return { mode: "tarballs", dir, registry, timeout };
  const required = (name: string): string => {
    const value = values.get(name);
    if (value === undefined) throw new Error(`${name} is required`);
    return value;
  };
  const version = required("--version");
  const repository = required("--repository");
  const commit = required("--commit");
  const workflow = values.get("--workflow") ?? defaultWorkflow;
  const ref = values.get("--ref") ?? `refs/tags/v${version}`;
  return { mode: "registry", version, expected: { repository, commit, workflow, ref }, registry, timeout };
}

/** gates/release/provenance-reference.json; throws naming the problem. */
export function parseReference(source: string): Reference {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch (error) {
    throw new Error(`provenance reference: not valid JSON (${error instanceof Error ? error.message : String(error)})`, { cause: error });
  }
  const root = isObject(value) ? value : {};
  const withProvenance = isObject(root.withProvenance) ? root.withProvenance : {};
  const withoutProvenance = isObject(root.withoutProvenance) ? root.withoutProvenance : {};
  const [name, version, repository, commit, workflow, ref] = ["name", "version", "repository", "commit", "workflow", "ref"].map((key) => text(withProvenance[key]));
  if (name === undefined || version === undefined || repository === undefined || commit === undefined || workflow === undefined || ref === undefined) {
    throw new Error("provenance reference: withProvenance needs name, version, repository, commit, workflow and ref");
  }
  const otherName = text(withoutProvenance.name);
  const otherVersion = text(withoutProvenance.version);
  if (otherName === undefined || otherVersion === undefined) throw new Error("provenance reference: withoutProvenance needs name and version");
  return { withProvenance: { name, version, repository, commit, workflow, ref }, withoutProvenance: { name: otherName, version: otherVersion } };
}

/**
 * The environment of every child process (FR-030; research.md R-11): an allow list, not the parent's minus named
 * variables. PATH, the proxy and the CA variables pass when the parent has them; HOME and TMPDIR are the temporary
 * home; npm's user and global configs are empty files; the cache is in the temporary directory; the registry is the
 * check's. Nothing else passes, no `npm_config_*` of the parent and no token variable among them.
 */
export function childEnv(parent: Readonly<Record<string, string | undefined>>, dirs: Dirs, registry: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const key of passed) {
    const value = parent[key];
    if (value !== undefined) env[key] = value;
  }
  return {
    ...env,
    HOME: dirs.home,
    TMPDIR: dirs.home,
    npm_config_userconfig: dirs.userconfig,
    npm_config_globalconfig: dirs.globalconfig,
    npm_config_cache: dirs.cache,
    npm_config_registry: registry,
  };
}

/** A GitHub repository URL as `owner/repo` (the form of `--repository`). */
function ownerRepo(url: string): string {
  return url.replace(/^(git\+)?https:\/\/github\.com\//, "").replace(/\.git$/, "");
}

/** Whether a statement subject names the package: `pkg:npm/<name>@<version>`, the scope's `@` purl-escaped or not. */
function namesPackage(subject: string, name: string, version: string): boolean {
  // Stryker disable next-line Regex: equivalent, an npm name and a version hold no ":" or "%", so a subject that can equal pkg:npm/<name>@<version> holds pkg:npm/%40 only at its start, anchored or not
  return subject.replace(/^pkg:npm\/%40/, "pkg:npm/@") === `pkg:npm/${name}@${version}`;
}

/**
 * The repository, commit, workflow and ref of the SLSA provenance v1 statement in an attestations response, or why it
 * names none: no provenance statement, or a statement for another package.
 */
export function decodeProvenance(name: string, version: string, body: string): Expected | string {
  const value: unknown = JSON.parse(body);
  // Stryker disable next-line ArrayDeclaration: equivalent, a placeholder item in place of no attestations is no object, so find() below finds no statement either way
  const attestations = isObject(value) && Array.isArray(value.attestations) ? (value.attestations as unknown[]) : [];
  const provenance = attestations.find((item) => isObject(item) && item.predicateType === provenanceType);
  const payload = isObject(provenance) && isObject(provenance.bundle) && isObject(provenance.bundle.dsseEnvelope) ? text(provenance.bundle.dsseEnvelope.payload) : undefined;
  if (payload === undefined) return "the registry's attestations hold no SLSA provenance v1 statement";
  const statement = JSON.parse(Buffer.from(payload, "base64").toString("utf8")) as {
    readonly subject?: readonly { readonly name?: string }[];
    readonly predicate?: {
      readonly buildDefinition?: {
        readonly externalParameters?: { readonly workflow?: { readonly repository?: string; readonly path?: string; readonly ref?: string } };
        readonly resolvedDependencies?: readonly { readonly digest?: { readonly gitCommit?: string } }[];
      };
    };
  };
  const subjects = (statement.subject ?? []).map((subject) => String(subject.name));
  if (!subjects.some((subject) => namesPackage(subject, name, version))) return `the provenance statement names ${subjects.join(", ")}, not pkg:npm/${name}@${version}`;
  const definition = statement.predicate?.buildDefinition;
  const workflow = definition?.externalParameters?.workflow;
  return {
    repository: ownerRepo(String(workflow?.repository)),
    commit: String(definition?.resolvedDependencies?.[0]?.digest?.gitCommit),
    workflow: String(workflow?.path),
    ref: String(workflow?.ref),
  };
}

/**
 * The provenance findings of one package (FR-031): `attestation-missing` for a 404 or a response without a statement
 * for it, else one mismatch per differing value, in the order repository, commit, workflow, ref. Any other HTTP status
 * cannot be judged: it throws.
 */
export function provenanceFindings(name: string, version: string, answer: AttestationAnswer, expected: Expected): string[] {
  const at = (rule: InstallRule, message: string): string => finding(name, version, rule, message);
  if (answer.status === 404) return [at("attestation-missing", "the registry has no attestation for it (HTTP 404)")];
  if (answer.status !== 200) throw new Error(`${name}@${version}: the attestations endpoint answered HTTP ${String(answer.status)}`);
  const actual = decodeProvenance(name, version, answer.body);
  if (typeof actual === "string") return [at("attestation-missing", actual)];
  const fields = [
    ["repository", "repository-mismatch"],
    ["commit", "commit-mismatch"],
    ["workflow", "workflow-mismatch"],
    ["ref", "ref-mismatch"],
  ] as const;
  return fields.filter(([key]) => actual[key] !== expected[key]).map(([key, rule]) => at(rule, `the provenance names ${key} ${actual[key]}, expected ${expected[key]}`));
}

/**
 * The signature findings of one `npm audit signatures --json` run (FR-031): `signature-invalid` for each invalid and
 * each missing entry. npm's own error, output that is not JSON, or a failure that names no package cannot be judged:
 * they throw.
 */
export function signatureFindings(audit: CommandResult): string[] {
  let value: unknown;
  try {
    value = JSON.parse(audit.stdout);
  } catch {
    throw new Error(`npm audit signatures printed no JSON (exit ${String(audit.exitCode)}: ${audit.stdout.slice(0, 200)})`);
  }
  const report = isObject(value) ? value : {};
  if (isObject(report.error)) throw new Error(`npm audit signatures failed: ${String(report.error.summary)}`);
  const entries = (key: string): Record<string, unknown>[] => (Array.isArray(report[key]) ? (report[key] as unknown[]).filter(isObject) : []);
  const lines = [
    ...entries("invalid").map((entry) =>
      finding(String(entry.name), String(entry.version), "signature-invalid", `${String(entry.code)}: the registry signature does not verify (keyid ${String(entry.keyid)})`),
    ),
    ...entries("missing").map((entry) => finding(String(entry.name), String(entry.version), "signature-invalid", "missing: the registry provides signing keys, but the package has no signature")),
  ];
  if (audit.exitCode !== 0 && lines.length === 0) throw new Error(`npm audit signatures exited ${String(audit.exitCode)} and named no package`);
  return lines;
}

/** A version's numeric parts, or undefined when it is not `<major>.<minor>.<patch>`. */
function parts(version: string): [number, number, number] | undefined {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match === null ? undefined : [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Whether `installed` satisfies `^<base>` for a base of 1.0.0 or later: the same major version, and not older. */
function admits(base: string, installed: string): boolean {
  const want = parts(base);
  const have = parts(installed);
  if (want === undefined || have?.[0] !== want[0]) return false;
  return have[1] > want[1] || (have[1] === want[1] && have[2] >= want[2]);
}

/**
 * The peer step (Story 4 scenario 4; research.md R-11, R-12): the installed elements manifest must declare
 * `@ocelle/tokens` at `^<version>`; unless only the declaration is checked (`--from-tarballs`), tokens must be installed
 * beside it at a version that range admits.
 */
export function peerFindings(
  version: string,
  elementsManifest: Readonly<Record<string, unknown>> | undefined,
  tokensManifest: Readonly<Record<string, unknown>> | undefined,
  declaredOnly: boolean,
): string[] {
  const at = (message: string): string => finding(elements, version, "peer-unresolved", message);
  const range = `^${version}`;
  const peers = elementsManifest?.peerDependencies;
  const declared = isObject(peers) ? peers[tokens] : undefined;
  if (declared === undefined) return [at(`declares no peer ${tokens}; expected ${range}`)];
  if (declared !== range) return [at(`declares the peer ${tokens} at ${typeof declared === "string" ? declared : JSON.stringify(declared)}, not ${range}`)];
  if (declaredOnly) return [];
  if (tokensManifest === undefined) return [at(`${tokens} is not installed beside it`)];
  const installed = String(tokensManifest.version);
  return admits(version, installed) ? [] : [at(`${tokens} ${installed} is installed beside it, which ${range} does not admit`)];
}

/** The page the browser adapter serves: the two stylesheets by <link>, the browser build as a module, one ocelle-button. */
export function pageHtml(assets: readonly string[]): string {
  const tags = assets.map((asset) => (asset.endsWith(".css") ? `<link rel="stylesheet" href="/${asset}">` : `<script type="module" src="/${asset}"></script>`));
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>install-check</title>\n${tags.join("\n")}\n</head>\n<body>\n<ocelle-button>install-check</ocelle-button>\n</body>\n</html>\n`;
}

/** The @ocelle package a served URL belongs to; elements (the page's script) when it names none. */
function owner(url: string): string {
  return ocellePackages.find((name) => url.includes(`/${name}/`)) ?? elements;
}

/** The browser findings (FR-030): each CSP violation by the package it came from, each request off the origin, ocelle-button undefined. */
export function browserFindings(version: string, report: BrowserReport): string[] {
  return [
    ...report.violations.map((violation) => finding(owner(violation.source), version, "csp-violation", `${violation.directive} blocked ${violation.blocked}`)),
    ...report.requests.map((url) => finding(elements, version, "network-request", `${url}, a request off the page's origin, aborted`)),
    ...(report.defined ? [] : [finding(elements, version, "element-undefined", "ocelle-button is not defined after the page loaded browser.js")]),
  ];
}

/** The first line of a command's output, for a message: its stderr, else its stdout, at most 200 characters. */
function detail(result: CommandResult): string {
  const source = result.stderr.trim() === "" ? result.stdout : result.stderr;
  // Stryker disable next-line StringLiteral: equivalent, split() returns at least one item, so the fallback after ?? is never taken
  const first = source.trim().split(/\r?\n/)[0] ?? "";
  return first === "" ? `exit ${String(result.exitCode)}` : `exit ${String(result.exitCode)}: ${first.slice(0, 200)}`;
}

/** The temporary directories and empty npm configs of one run, under `work`; returns the child environment. */
function prepare(work: string, parent: Readonly<Record<string, string | undefined>>, registry: string): Record<string, string> {
  const dirs: Dirs = { home: join(work, "home"), userconfig: join(work, "npmrc-user"), globalconfig: join(work, "npmrc-global"), cache: join(work, "cache") };
  // Stryker disable next-line BooleanLiteral, ObjectLiteral: equivalent, the home is a new directory directly under the existing work directory, which a non-recursive mkdir makes as well
  mkdirSync(dirs.home, { recursive: true });
  // Stryker disable next-line BooleanLiteral, ObjectLiteral: equivalent, the cache is a new directory directly under the existing work directory, which a non-recursive mkdir makes as well
  mkdirSync(dirs.cache, { recursive: true });
  writeFileSync(dirs.userconfig, "");
  writeFileSync(dirs.globalconfig, "");
  return childEnv(parent, dirs, registry);
}

/** A fresh `{"private": true}` project under `work`. */
function project(work: string, name: string): string {
  const dir = join(work, name);
  // Stryker disable next-line BooleanLiteral, ObjectLiteral: equivalent, the project is a new directory directly under the existing work directory, which a non-recursive mkdir makes as well
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), '{"private": true}\n');
  return dir;
}

/** An installed package's manifest, or undefined when it is not installed. */
function installedManifest(dir: string, name: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(readFileSync(join(dir, "node_modules", name, "package.json"), "utf8")) as Record<string, unknown>;
  }
  // Stryker disable next-line BlockStatement: equivalent, an empty catch block returns undefined as the catch's own return does
  catch {
    return undefined;
  }
}

/** Every file of an installed package, by its path below the package directory. */
function packageFiles(root: string, below = ""): string[] {
  return readdirSync(join(root, below), { withFileTypes: true }).flatMap((entry) => {
    const path = below === "" ? entry.name : `${below}/${entry.name}`;
    return entry.isDirectory() ? packageFiles(root, path) : [path];
  });
}

/** The entry points (R-05) the installed package declares but does not hold, as findings. */
function entryPointFindings(project: string, name: string, version: string, manifest: Readonly<Record<string, unknown>>): string[] {
  const files = packageFiles(join(project, "node_modules", name));
  return entryPoints(manifest).flatMap(({ label, target }) => {
    if (target.includes("*")) {
      return files.some((path) => patternMatch(target, path)) ? [] : [finding(name, version, "entry-point-unresolved", `${label} names the pattern ${target}, which matches no file of the installed package`)];
    }
    return files.includes(target) ? [] : [finding(name, version, "entry-point-unresolved", `${label} names ${target}, which the installed package does not hold`)];
  });
}

/** The page's assets as node_modules paths, or the finding for the first export the page needs that is not declared. */
function assets(manifests: ReadonlyMap<string, Readonly<Record<string, unknown>>>, version: string): string[] | string {
  const found: string[] = [];
  for (const [name, key] of pageAssets) {
    const exported = manifests.get(name)?.exports;
    const target = isObject(exported) ? text(exported[key]) : undefined;
    if (target === undefined) return finding(name, version, "entry-point-unresolved", `exports "${key}" is not declared; the browser load needs it`);
    // Stryker disable next-line Regex: equivalent, Node accepts only an exports target that starts with ./ (ERR_INVALID_PACKAGE_TARGET), so its first ./ is at its start, anchored or not
    found.push(`${name}/${target.replace(/^\.\//, "")}`);
  }
  return found;
}

/** The packages npm's failed install output names; all of them when it names none. */
function failedInstall(result: CommandResult, names: readonly string[], version: string): string[] {
  const output = `${result.stdout}\n${result.stderr}`;
  const named = names.filter((name) => output.includes(name));
  return (named.length === 0 ? names : named).map((name) => finding(name, version, "install-failed", `npm install failed (${detail(result)})`));
}

/** Waits until every package is on the registry, retrying every 30 s until the bound; a not-visible finding per package still missing. */
async function visibility(version: string, registry: string, timeout: number, env: Readonly<Record<string, string>>, cwd: string, ports: Ports): Promise<string[]> {
  const start = ports.clock.now();
  const lines: string[] = [];
  for (const name of ocellePackages) {
    for (;;) {
      const answer = await ports.run("npm", ["view", `${name}@${version}`, "version", "--json"], cwd, env);
      if (classifyView(answer, version).state === "found") break;
      if (ports.clock.now() - start >= timeout) {
        lines.push(finding(name, version, "not-visible", `not visible on ${registry} after ${String(timeout / 1000)} s (npm view: ${detail(answer)})`));
        break;
      }
      await ports.clock.sleep(retryInterval);
    }
  }
  return lines;
}

/** The result of a run with findings: exit 1 with the findings and their count. */
function failed(findings: readonly string[]): CheckResult {
  return { exit: 1, lines: [...findings, `${gate}: ${plural(findings.length, "finding")}`], errors: [] };
}

/** The result of a run: exit 1 with the findings and their count, or exit 0 with `summary`. */
function result(findings: readonly string[], summary: string): CheckResult {
  return findings.length > 0 ? failed(findings) : { exit: 0, lines: [summary], errors: [] };
}

/** The version of the three tarballs in `dir` (one per package, pnpm pack's names), or throws naming the problem. */
function tarballSpecs(dir: string): { readonly version: string; readonly specs: string[] } {
  const found = packageTarballs(readdirSync(dir).map((file) => ({ file, bytes: new Uint8Array() })));
  if (typeof found === "string") throw new Error(`--from-tarballs ${dir}: ${found}`);
  const [first] = found as [(typeof found)[number]];
  return { version: first.version, specs: found.map((one) => join(dir, one.file)) };
}

/**
 * The install check of `--version` (registry mode) or `--from-tarballs` (FR-030 to FR-033): visibility (registry mode),
 * the install, the entry points, the Node import of tokens, the browser load, the signatures and provenance (registry
 * mode), and the peer step (a second project in registry mode; the declared peer only with tarballs).
 */
export async function installCheck(options: Options, parent: Readonly<Record<string, string | undefined>>, work: string, ports: Ports): Promise<CheckResult> {
  if (options.mode === "rehearse") throw new Error("installCheck: --rehearse runs through rehearse()");
  const env = prepare(work, parent, options.registry);
  const { version, specs } = options.mode === "tarballs" ? tarballSpecs(options.dir) : { version: options.version, specs: ocellePackages.map((name) => `${name}@${options.version}`) };
  const dir = project(work, "project");
  if (options.mode === "registry") {
    const missing = await visibility(version, options.registry, options.timeout, env, dir, ports);
    if (missing.length > 0) return failed(missing);
  }
  const installed = await ports.run("npm", [...installFlags, ...(options.mode === "tarballs" ? ["--legacy-peer-deps"] : []), ...specs], dir, env);
  if (installed.exitCode !== 0) return failed(failedInstall(installed, ocellePackages, version));
  const manifests = new Map(ocellePackages.map((name) => [name, installedManifest(dir, name) ?? {}]));
  const findings = ocellePackages.flatMap((name) => entryPointFindings(dir, name, version, manifests.get(name) ?? {}));
  // The error's own message, first: Node's uncaught-error report starts with the file and line, not the cause.
  const importer = `try { await import(${JSON.stringify(tokens)}); } catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exit(1); }`;
  const imported = await ports.run("node", ["--input-type=module", "--eval", importer], dir, env);
  if (imported.exitCode !== 0) findings.push(finding(tokens, version, "import-failed", `import("${tokens}") failed in Node (${detail(imported)})`));
  const page = assets(manifests, version);
  if (typeof page === "string") findings.push(page);
  else if (findings.length === 0) findings.push(...browserFindings(version, await ports.browser(join(dir, "node_modules"), page)));
  if (options.mode === "registry") {
    findings.push(...signatureFindings(await ports.verifier.audit(dir, env)));
    for (const name of ocellePackages) findings.push(...provenanceFindings(name, version, await ports.verifier.attestations(name, version), options.expected));
    const peer = project(work, "peer");
    const alone = await ports.run("npm", [...installFlags, `${elements}@${version}`], peer, env);
    if (alone.exitCode !== 0) findings.push(...failedInstall(alone, [elements], version));
    else findings.push(...peerFindings(version, installedManifest(peer, elements), installedManifest(peer, tokens), false));
    return result(findings, `${gate}: ${tokens}, ${styles} and ${elements} ${version} from ${options.registry}: no finding`);
  }
  findings.push(...peerFindings(version, manifests.get(elements), undefined, true));
  return result(findings, `${gate}: the tarballs of ${tokens}, ${styles} and ${elements} ${version}: no finding (no provenance step; the peer step checks the declared peer only)`);
}

/** One case of `--rehearse`: its name, the package, the values expected of its provenance and the rule it must fail with. */
interface RehearseCase {
  readonly name: string;
  readonly pkg: { readonly name: string; readonly version: string };
  readonly expected: Expected;
  readonly rule: InstallRule | "pass";
}

/** The rule of a finding line. */
function ruleOf(line: string): string {
  return String(line.split(": ")[2]);
}

/**
 * `--rehearse` (FR-034; research.md R-11): installs the two reference packages, audits their signatures and judges six
 * cases with the verifier's attestations: the pass case must pass; a wrong repository, commit, workflow and ref must
 * each fail with their own mismatch; the package without provenance must fail with attestation-missing. Each case's
 * actual rules are its package's signature findings and its provenance findings. Exit 0 only if all six behave.
 */
export async function rehearse(reference: Reference, registry: string, parent: Readonly<Record<string, string | undefined>>, work: string, ports: Ports): Promise<CheckResult> {
  const env = prepare(work, parent, registry);
  const dir = project(work, "project");
  const { withProvenance: good, withoutProvenance: bare } = reference;
  const labels = [`${good.name}@${good.version}`, `${bare.name}@${bare.version}`];
  const installed = await ports.run("npm", [...installFlags, ...labels], dir, env);
  if (installed.exitCode !== 0) throw new Error(`rehearse: npm install of ${labels.join(" and ")} failed (${detail(installed)})`);
  const signatures = signatureFindings(await ports.verifier.audit(dir, env));
  const answers = new Map<string, AttestationAnswer>();
  for (const pkg of [good, bare]) answers.set(`${pkg.name}@${pkg.version}`, await ports.verifier.attestations(pkg.name, pkg.version));
  const expected: Expected = { repository: good.repository, commit: good.commit, workflow: good.workflow, ref: good.ref };
  // The planted values of the wrong-value cases, each different from the reference's own. No case's line prints them.
  // Stryker disable next-line StringLiteral: equivalent, an empty commit differs from the reference's 40-character commit as forty zeros do
  const zeros = "0".repeat(40);
  // Stryker disable next-line StringLiteral: equivalent, an empty repository differs from the reference's owner/repo as the planted one does
  const wrongRepository = `${expected.repository}-planted`;
  // Stryker disable next-line StringLiteral: equivalent, an empty commit differs from the reference's 40-character commit as forty ones do
  const wrongCommit = expected.commit === zeros ? "1".repeat(40) : zeros;
  // Stryker disable next-line StringLiteral: equivalent, an empty workflow path differs from the reference's workflow path as the planted one does
  const wrongWorkflow = ".github/workflows/planted.yml";
  // Stryker disable next-line StringLiteral: equivalent, an empty ref differs from the reference's ref as the planted one does
  const wrongRef = "refs/tags/planted";
  const cases: RehearseCase[] = [
    { name: "pass case", pkg: good, expected, rule: "pass" },
    { name: "wrong repository", pkg: good, expected: { ...expected, repository: wrongRepository }, rule: "repository-mismatch" },
    { name: "wrong commit", pkg: good, expected: { ...expected, commit: wrongCommit }, rule: "commit-mismatch" },
    { name: "wrong workflow", pkg: good, expected: { ...expected, workflow: wrongWorkflow }, rule: "workflow-mismatch" },
    { name: "wrong ref", pkg: good, expected: { ...expected, ref: wrongRef }, rule: "ref-mismatch" },
    { name: "no provenance", pkg: bare, expected, rule: "attestation-missing" },
  ];
  let behaving = 0;
  const lines = cases.map((one) => {
    const label = `${one.pkg.name}@${one.pkg.version}`;
    const own = signatures.filter((line) => line.startsWith(`${label}: `));
    // Stryker disable next-line StringLiteral: equivalent, the loop above sets an answer for both packages, so the fallback after ?? is never taken
    const rules = [...own, ...provenanceFindings(one.pkg.name, one.pkg.version, answers.get(label) ?? { status: 404, body: "" }, one.expected)].map(ruleOf);
    const actual = rules.length === 0 ? "pass" : rules.join(", ");
    const behaves = actual === one.rule;
    if (behaves) behaving += 1;
    return `rehearse: ${one.name} ${label}: expected ${one.rule}, actual ${actual}${behaves ? "" : ": does not behave"}`;
  });
  return { exit: behaving === cases.length ? 0 : 1, lines: [...lines, `${gate}: rehearse: ${String(behaving)} of ${String(cases.length)} cases behave`], errors: [] };
}
