import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { classifyMutants, shadowMutantInventory } from "./report.ts";
import type { MutantVerdict, RunEntry, StrykerRun } from "./report.ts";

export type MutationScope = "ordinary" | "elements";

export interface MutationConfiguration {
  readonly scope: MutationScope;
  readonly sha256: string;
}

interface MutationPosition {
  readonly line: number;
  readonly column: number;
}

export interface MutantIdentity {
  readonly configuration: MutationConfiguration;
  readonly path: string;
  readonly location: { readonly start: MutationPosition; readonly end: MutationPosition };
  readonly mutator: string;
  readonly replacement?: string;
}

interface ConsumedInput {
  readonly path: string;
  readonly resolvedPath: string;
  readonly sha256: string;
}

export interface OriginalInputs {
  readonly invocationId: string;
  readonly base: string;
  readonly head: string;
  readonly tree?: string;
  readonly configuration: MutationConfiguration;
  readonly selection: readonly RunEntry[];
  readonly reads: readonly ConsumedInput[];
  readonly runtimeSha256: string;
  readonly launchSha256: string;
}

export interface OriginalObservation {
  readonly inputs: OriginalInputs;
  readonly run: StrykerRun;
  readonly generated: readonly MutantIdentity[];
  readonly completion?: {
    readonly invocationId: string;
    readonly stage: "reporter" | "after-disposal";
    readonly outcome: "normal" | "quality-threshold" | "failed";
    readonly reportSha256: string;
  };
  readonly childClosure?: {
    readonly invocationId: string;
    readonly exitCode: number | null;
    readonly closed: boolean;
  };
}

interface UnavailableEvidence {
  readonly kind: "unavailable";
  readonly reason: string;
}

export type OriginalEvidence = UnavailableEvidence | {
  readonly kind: "verified";
  readonly verdict: Extract<MutantVerdict, { readonly ok: true }>;
  readonly retryTargets: readonly MutantIdentity[];
};

export interface RetryExpectation {
  readonly target: MutantIdentity;
  readonly generated: readonly MutantIdentity[];
}

export interface RetryInventory {
  readonly discovered: readonly MutantIdentity[];
  readonly evaluated: readonly MutantIdentity[];
  readonly results: readonly { readonly target: MutantIdentity; readonly status: string }[];
}

export type RetryEvidence = UnavailableEvidence | {
  readonly kind: "verified";
  readonly result: RetryInventory["results"][number];
};

const terminalStatuses = new Set(["Killed", "Survived", "NoCoverage", "Timeout", "RuntimeError", "CompileError", "Ignored"]);
const mutationScopes = new Set<string>(["ordinary", "elements"]);

function unavailable(reason: string): UnavailableEvidence {
  return { kind: "unavailable", reason };
}

function boundInputs(expected: OriginalInputs, observed: OriginalInputs): boolean {
  const { reads: heldReads, ...held } = expected;
  const { reads: reportedReads, ...reported } = observed;
  const observedByPath = new Map(reportedReads.map((read) => [read.path, read]));
  return isDeepStrictEqual(held, reported)
    && heldReads.length === reportedReads.length
    && observedByPath.size === reportedReads.length
    && new Set(heldReads.map(({ path }) => path)).size === heldReads.length
    && heldReads.every((read) => isDeepStrictEqual(read, observedByPath.get(read.path)))
    && held.selection.every(({ path }) => observedByPath.has(path));
}

function identityKey({ configuration, path, location: { start, end }, mutator, replacement }: MutantIdentity): string {
  return JSON.stringify([configuration.scope, configuration.sha256, path, start.line, start.column, end.line, end.column, mutator, replacement]);
}

function validPosition({ line, column }: MutationPosition): boolean {
  return Number.isSafeInteger(line) && line > 0 && Number.isSafeInteger(column) && column >= 0;
}

function validIdentity({ configuration, path, location: { start, end }, mutator, replacement }: MutantIdentity): boolean {
  return mutationScopes.has(configuration.scope)
    && /^[a-f0-9]{64}$/.test(configuration.sha256) && path !== "" && mutator !== ""
    && validPosition(start) && validPosition(end)
    && (start.line < end.line || (start.line === end.line && start.column <= end.column))
    && (replacement === undefined || typeof replacement === "string");
}

function inventoryProblem(label: string, expected: readonly MutantIdentity[], observed: readonly MutantIdentity[]): string | undefined {
  if ([...expected, ...observed].some((identity) => !validIdentity(identity))) return `${label} has an invalid mutant identity or location`;
  const required = new Set(expected.map(identityKey));
  const actual = new Set(observed.map(identityKey));
  if (required.size !== expected.length || actual.size !== observed.length) return `${label} has a duplicate mutant identity`;
  if (actual.size < required.size) return `${label} is missing expected mutants`;
  if (actual.size > required.size || [...actual].some((key) => !required.has(key))) return `${label} has an unexpected mutant identity`;
  return undefined;
}

interface ReportedMutant {
  readonly location: MutantIdentity["location"];
  readonly mutatorName: string;
  readonly replacement?: string;
  readonly status: string;
}

/** Inspect member tokens before the shared JSON readers collapse duplicate decoded names. */
function hasDuplicateJsonMember(text: string): boolean {
  const containers: (Set<string> | undefined)[] = [];
  for (let cursor = 0; cursor < text.length; cursor += 1) {
    const token = text[cursor];
    if (token === "{") containers.push(new Set());
    if (token === "[") containers.push(undefined);
    if (token === "}" || token === "]") containers.pop();
    if (token !== '"') continue;

    const start = cursor;
    for (cursor += 1; cursor < text.length; cursor += 1) {
      if (text[cursor] === "\\") cursor += 1;
      else if (text[cursor] === '"') break;
    }
    let after = cursor + 1;
    while (after < text.length && " \t\r\n".includes(text.charAt(after))) after += 1;
    const members = containers.at(-1);
    if (text[after] !== ":" || members === undefined) continue;

    let key: string;
    try {
      key = JSON.parse(text.slice(start, cursor + 1)) as string;
    } catch {
      // The shared reader reports malformed JSON. A valid key always decodes to a string.
      return false;
    }
    if (members.has(key)) return true;
    members.add(key);
  }
  return false;
}

export function validateOriginalEvidence(expected: OriginalInputs, observed?: OriginalObservation): OriginalEvidence {
  if (expected.selection.length === 0 && observed === undefined) {
    const verdict = classifyMutants({ report: '{"files":{}}', exitCode: 0, output: "" }, []);
    return verdict.ok ? { kind: "verified", verdict, retryTargets: [] } : unavailable(verdict.cause);
  }
  if (observed === undefined) return unavailable("original observation is missing");

  const { completion, childClosure, inputs, run, generated } = observed;
  if (!boundInputs(expected, inputs)) return unavailable("original inputs do not match the held read and selection evidence");
  if (completion?.stage !== "after-disposal" || completion.invocationId !== expected.invocationId) {
    return unavailable("original completion is not bound to disposal of this invocation");
  }
  const completed = (completion.outcome === "normal" && run.exitCode === 0)
    || (completion.outcome === "quality-threshold" && run.exitCode === 1);
  if (!completed) return unavailable("original completion outcome does not establish a completed run");
  if (run.initialRun === "failed tests" || run.initialRun === "deadline") {
    return unavailable("original completion contradicts the attributed initial test run failure");
  }
  if (childClosure?.closed !== true || childClosure.invocationId !== expected.invocationId || childClosure.exitCode !== run.exitCode) {
    return unavailable("original child closure or exit status is not independently established");
  }
  if (run.report === undefined || createHash("sha256").update(run.report).digest("hex") !== completion.reportSha256) {
    return unavailable("original report bytes do not match the completion digest");
  }
  if (hasDuplicateJsonMember(run.report)) return unavailable("original report has a duplicate JSON member");

  // The shared shadow reader validates every raw row, independently of the changed-line verdict.
  const raw = shadowMutantInventory(run, []);
  if (!raw.ok) return unavailable(raw.cause);
  const { files } = JSON.parse(run.report) as { readonly files: Readonly<Record<string, { readonly mutants: readonly ReportedMutant[] }>> };
  const selected = new Map(expected.selection.map(({ path, ranges }) => [path, ranges]));
  if (selected.size !== expected.selection.length || Object.keys(files).some((path) => !selected.has(path))) {
    return unavailable("original report has a duplicate or unexpected selection path");
  }
  const rows = expected.selection.flatMap(({ path }) => (files[path]?.mutants ?? []).map(({ mutatorName, location, replacement, status }) => ({
    identity: { configuration: { ...expected.configuration }, path, location, mutator: mutatorName,
      ...(replacement === undefined ? {} : { replacement }) }, status,
  })));
  if (rows.some(({ status }) => !terminalStatuses.has(status))) return unavailable("original result inventory contains a nonterminal status");
  const problem = inventoryProblem("original result inventory", generated, rows.map(({ identity }) => identity));
  if (problem !== undefined) return unavailable(problem);

  const verdict = classifyMutants(run, expected.selection);
  if (!verdict.ok) return unavailable(verdict.cause);
  const retryTargets = rows.filter(({ identity: { path, location: { start, end } }, status }) => status === "Timeout"
    && selected.get(path)?.some((range) => start.line <= range.end && end.line >= range.start)).map(({ identity }) => identity);
  return { kind: "verified", verdict, retryTargets };
}

export function reconcileRetryEvidence(expected: RetryExpectation, observed: RetryInventory): RetryEvidence {
  if (!expected.generated.some((row) => identityKey(row) === identityKey(expected.target))) {
    return unavailable("retry target identity is missing from the original inventory");
  }
  const discovery = inventoryProblem("retry discovery inventory", expected.generated, observed.discovered);
  if (discovery !== undefined) return unavailable(discovery);
  const evaluation = inventoryProblem("retry evaluation inventory", [expected.target], observed.evaluated);
  if (evaluation !== undefined) return unavailable(evaluation);
  const results = inventoryProblem("retry result inventory", [expected.target], observed.results.map(({ target }) => target));
  if (results !== undefined) return unavailable(results);
  const [result] = observed.results;
  if (result === undefined || !terminalStatuses.has(result.status)) return unavailable("retry result does not have a terminal status");
  return { kind: "verified", result };
}
