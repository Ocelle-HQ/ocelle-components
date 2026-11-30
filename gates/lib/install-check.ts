// The install check (030 FR-030 to FR-034; research.md R-05, R-11, R-12; contracts/install-check.md). Scaffold: the
// exported signatures only; the behaviour arrives with phase 4's green commit.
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

/** The parsed command line: registry mode, `--from-tarballs` or `--rehearse`. */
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

/** One CSP violation the page reported. */
export interface Violation {
  readonly directive: string;
  readonly blocked: string;
  readonly source: string;
}

/** What the browser load saw. */
export interface BrowserReport {
  readonly defined: boolean;
  readonly violations: readonly Violation[];
  readonly requests: readonly string[];
}

/** The ports of the check: child processes, the browser, the verifier and the clock. */
export interface Ports {
  readonly run: (command: "npm" | "node", args: readonly string[], cwd: string, env: Readonly<Record<string, string>>) => Promise<CommandResult>;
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

/** Marks the scaffold's parameters as read. */
function unread(...values: readonly unknown[]): number {
  return values.length;
}

const notImplemented = (): never => {
  throw new Error("not implemented");
};

export function finding(name: string, version: string | undefined, rule: InstallRule, message: string): string {
  unread(name, version, rule, message);
  return notImplemented();
}

export function parseOptions(args: readonly string[]): Options {
  unread(args);
  return notImplemented();
}

export function parseReference(text: string): Reference {
  unread(text);
  return notImplemented();
}

export function childEnv(parent: Readonly<Record<string, string | undefined>>, dirs: Dirs, registry: string): Record<string, string> {
  unread(parent, dirs, registry);
  return notImplemented();
}

export function decodeProvenance(name: string, version: string, body: string): Expected | string {
  unread(name, version, body);
  return notImplemented();
}

export function provenanceFindings(name: string, version: string, answer: AttestationAnswer, expected: Expected): string[] {
  unread(name, version, answer, expected);
  return notImplemented();
}

export function signatureFindings(audit: CommandResult): string[] {
  unread(audit);
  return notImplemented();
}

export function peerFindings(
  version: string,
  elements: Readonly<Record<string, unknown>> | undefined,
  tokens: Readonly<Record<string, unknown>> | undefined,
  declaredOnly: boolean,
): string[] {
  unread(version, elements, tokens, declaredOnly);
  return notImplemented();
}

export function browserFindings(version: string, report: BrowserReport): string[] {
  unread(version, report);
  return notImplemented();
}

export function pageHtml(assets: readonly string[]): string {
  unread(assets);
  return notImplemented();
}

export function installCheck(options: Options, parent: Readonly<Record<string, string | undefined>>, work: string, ports: Ports): Promise<CheckResult> {
  unread(options, parent, work, ports);
  return Promise.resolve({ exit: 2, lines: [], errors: ["not implemented"] });
}

export function rehearse(reference: Reference, registry: string, parent: Readonly<Record<string, string | undefined>>, work: string, ports: Ports): Promise<CheckResult> {
  unread(reference, registry, parent, work, ports);
  return Promise.resolve({ exit: 2, lines: [], errors: ["not implemented"] });
}
