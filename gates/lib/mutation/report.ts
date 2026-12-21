// Classification of a Stryker JSON report (FR-011 as amended on 2026-11-02, contracts/gate-cli.md, mutation row):
// only mutants on changed lines decide; Survived and NoCoverage are findings; Killed, Timeout and RuntimeError are
// killed, CompileError is invalid and Ignored is an equivalent record, all of which pass; no usable report, or a
// mutant left in any other state, means the gate could not run. Stryker lists only files with mutants, so a changed
// file the report does not list has none on its changed lines (a type-only or comment-only change) and passes; the
// gate checks before Stryker runs that every changed path can be passed to it verbatim (phase 3 round 7, O7-02).
// That holds only for a file Stryker read: Stryker 10.1.1 never reads a file under a folder named node_modules,
// .git, .next, .nuxt, .svelte-kit or .stryker-tmp and only logs `Glob pattern "<entry>" did not result in any
// files.`, so before the report is classified, any such line in Stryker's output means could not run, naming each
// entry as logged (phase 3 round 12, O12-01; research.md R-08 "Unread `mutate` entries").
// Mission 007 (spec FR-001 to FR-003, data-model § Mutant verdict): the verdict also holds what no test was seen
// killing on changed lines, for the gate to report without changing the verdict: the Timeout and the CompileError
// mutants, each in changed-file order, then start line, start column and mutant id compared as a number (an id that is
// not a decimal integer after every numeric one, by string), and the zero-mutant entries, the entries with no mutant
// on their changed lines (named by their `--files` entry, else by path), in changed-file order.
// Mission 019 (gate gap rule (c); 001 contracts/gate-cli.md, mutation row, amendment 2026-11-19): when every mutant on
// a changed file's changed lines is a CompileError and all of them carry one diagnostic of that file itself (same
// path, line and TS code, read from the `statusReason` lines Stryker 10.1.1's TypeScript checker writes as
// `<path>(<line>,<col>): error TS<code>: <message>`) on a line none of them spans, the checker rejected the file, not
// its mutants: the gate could not run. A CompileError outside such a failure stays invalid and passes.
import { stripVTControlCharacters } from "node:util";
import { oneLine, plural } from "../findings.ts";
import type { Finding } from "../findings.ts";
import type { ToolRun } from "../spawn.ts";
import type { ChangedFile } from "./ranges.ts";

/** A JSON value as an object record when it is one, else undefined — the mutation report's shape guards. */
export function record(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Readonly<Record<string, unknown>>
    : undefined;
}

/** One Stryker run as the mutation gate saw it. */
export interface StrykerRun {
  /** The JSON report's text, or undefined when Stryker wrote none. */
  readonly report: string | undefined;
  /** Stryker's exit code (null when it was killed by a signal). */
  readonly exitCode: number | null;
  /** Stryker's stdout and stderr together. */
  readonly output: string;
  /** Initial-run diagnostics influence a missing report's explanation, never its verdict. */
  readonly initialRun?: InitialTestRun["kind"] | undefined;
}

type InitialTestRun =
  | { readonly kind: "passed"; readonly baseline: { readonly tests: number; readonly elapsedMs: number } }
  | { readonly kind: "deadline"; readonly loggedSeconds: number | undefined }
  | { readonly kind: "failed tests"; readonly loggedSeconds: number | undefined; readonly names?: readonly string[] }
  | { readonly kind: "indeterminate" };

interface DryRunRecord {
  readonly level: "INFO" | "ERROR";
  readonly message: string;
  readonly timestampSeconds: number;
}

// Stryker 10.1.1 logging-event.js and 3-dry-run-executor.js define the record envelope and messages.
const dryRunFailed = "One or more tests failed in the initial test run:";
const dryRunTimedOut = "Initial test run timed out!";
const dryRunFailedSummary = "There were failed tests in the initial test run.";
const initialRunErrors = [dryRunFailed, dryRunTimedOut, dryRunFailedSummary, "Something went wrong in the initial test run"];

function dryRunRecords(stream: string, pid: number): DryRunRecord[] {
  const dryRunLogger = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d) \(([1-9]\d*)\) (INFO|ERROR) DryRunExecutor (.+)$/;
  return stripVTControlCharacters(stream).split(/\r?\n/).flatMap((line) => {
    // Stryker disable next-line ArrayDeclaration: equivalent, a fallback array's first item is discarded and the missing owner still rejects the line
    const [, hour, minute, second, owner, level, message] = dryRunLogger.exec(line) ?? [];
    if (owner !== String(pid) || (level !== "INFO" && level !== "ERROR") || message === undefined) return [];
    return [{ level, message, timestampSeconds: Number(hour) * 3600 + Number(minute) * 60 + Number(second) }];
  });
}

/** The test names Stryker lists under its failed-initial-run record, tab-indented in the runner stream; the indented error text under each name follows a second tab. */
function dryRunFailNames(stream: string): string[] {
  const lines = stripVTControlCharacters(stream).split(/\r?\n/);
  const start = lines.findIndex((line) => line.endsWith(dryRunFailed));
  if (start === -1) return [];
  const names: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith("\t") || line.startsWith("\t\t")) break;
  // Stryker disable next-line MethodExpression: equivalent, every line that reaches here starts with exactly one tab, so trim() erases it as slice(1) does, and the names Stryker lists carry no edge whitespace
    const name = line.slice(1).trim();
    if (name !== "" && !names.includes(name)) names.push(name);
  }
  return names.slice(0, 3);
}

/** Attribute one matching start and outcome in one stream to the process we launched. */
export function initialTestRun(run: ToolRun, invocationMs: number): InitialTestRun | undefined {
  const { pid } = run;
  if (pid === undefined) return undefined;
  const [records, conflict] = [run.stdout, run.stderr].map((stream) => dryRunRecords(stream, pid))
    .filter((records) => records.length > 0);
  if (records === undefined) return undefined;
  const [start, complete] = records;
  const unknown = { kind: "indeterminate" } as const;
  if (conflict !== undefined || records.length !== 2 || start?.level !== "INFO"
    || !/^Starting initial test run \([\w-]+ test runner with "(?:off|all|perTest)" coverage analysis\)\. This may take a while\.$/.test(start.message)
    || complete === undefined) {
    return unknown;
  }

  if (complete.level === "INFO") {
    // Stryker disable next-line ArrayDeclaration: equivalent, a fallback array's first item is discarded and the missing count and times still give an indeterminate outcome
    const [, count, net, overhead] = /^Initial test run succeeded\. Ran (\d+) tests in [^()]+ \(net (\d+(?:\.\d+)?(?:e[+-]?\d+)?) ms, overhead (\d+(?:\.\d+)?(?:e[+-]?\d+)?) ms\)\.$/.exec(complete.message) ?? [];
    const tests = Number(count);
    const elapsedMs = Number(net) + Number(overhead);
    return Number.isSafeInteger(tests) && tests > 0 && Number.isFinite(elapsedMs)
      ? { kind: "passed", baseline: { tests, elapsedMs } } : unknown;
  }

  const elapsed = (complete.timestampSeconds - start.timestampSeconds + 86_400) % 86_400;
  const loggedSeconds = elapsed > 0 && elapsed * 1000 <= invocationMs ? elapsed : undefined;
  if (complete.message === dryRunFailed) {
    const names = dryRunFailNames(run.stdout);
    const listed = names.length === 0 ? dryRunFailNames(run.stderr) : names;
    return listed.length === 0 ? { kind: "failed tests", loggedSeconds } : { kind: "failed tests", loggedSeconds, names: listed };
  }
  if (complete.message === dryRunTimedOut) return { kind: "deadline", loggedSeconds };
  return unknown;
}

/** The related-elements configuration inherits the JSON options. Stryker 10.1.1 defaults to 5 minutes. */
export function dryRunLimitMs(config: string | undefined): number | undefined {
  try {
    // Stryker disable next-line StringLiteral: equivalent, absent config returns undefined whether parsing yields null or throws on the empty string
    const settings: unknown = JSON.parse(config ?? "null");
    if (settings === null || typeof settings !== "object" || Array.isArray(settings)) return undefined;
    const minutes: unknown = "dryRunTimeoutMinutes" in settings ? settings.dryRunTimeoutMinutes : 5;
    if (typeof minutes !== "number" || minutes < 0) return undefined;
    const ms = minutes * 60_000;
    return Number.isFinite(ms) ? ms : undefined;
  }
  // Stryker disable next-line BlockStatement: equivalent, an empty terminal catch also returns undefined on a parse failure
  catch {
    return undefined;
  }
}

export function initialRunDiagnostic(initial: InitialTestRun, config: string, limitMs: number | undefined): string {
  const prefix = `mutation: initial test run (${config}): `;
  if (initial.kind === "passed") {
    return `${prefix}passed; ${plural(initial.baseline.tests, "test")}; ${String(initial.baseline.elapsedMs)} ms`;
  }
  if (initial.kind === "indeterminate") return `${prefix}cause indeterminate`;
  const elapsed = initial.loggedSeconds === undefined ? "" : `; ${String(initial.loggedSeconds)} s between logger records`;
  if (initial.kind === "failed tests") {
    const names = initial.names === undefined || initial.names.length === 0 ? "" : `; failing tests: ${initial.names.join("; ")}`;
    return `${prefix}failed tests${names}${elapsed}`;
  }
  const limit = limitMs === undefined ? "unavailable" : `${String(limitMs)} ms`;
  return `${prefix}deadline reached; configured limit ${limit}${elapsed}`;
}

/** A Timeout or CompileError mutant on a changed line, as the gate reports it (007 data-model § Undecided mutant). */
export interface UndecidedMutant {
  readonly path: string;
  /** The mutant's start line, as findings name it, even when that line is unchanged. */
  readonly line: number;
  readonly mutator: string;
  /** The replacement on one line, empty when Stryker gives none. */
  readonly replacement: string;
}

/**
 * The mutants on changed lines: findings, how many mutants decided, the Timeout and CompileError mutants and the
 * zero-mutant entries; or why the report cannot be used.
 */
export type MutantVerdict =
  | {
      readonly ok: true;
      readonly findings: readonly Finding[];
      readonly mutants: number;
      readonly timeouts: readonly UndecidedMutant[];
      readonly compileErrors: readonly UndecidedMutant[];
      readonly zeroEntries: readonly string[];
    }
  | { readonly ok: false; readonly cause: string };

/** A changed file of the run, named by its `--files` entry when it has one (shards.ts `selectFiles`). */
export type RunEntry = ChangedFile & { readonly entry?: string };

interface Mutant {
  readonly id: string;
  readonly mutatorName: string;
  readonly replacement?: string;
  readonly status: string;
  readonly statusReason?: string;
  readonly static?: boolean;
  readonly coveredBy?: readonly string[];
  readonly location: {
    readonly start: { readonly line: number; readonly column: number };
    readonly end: { readonly line: number; readonly column: number };
  };
}

type Files = Readonly<Record<string, { readonly mutants: readonly Mutant[] } | undefined>>;

const surviving = new Set(["Survived", "NoCoverage"]);
const passing = new Set(["Killed", "Timeout", "RuntimeError", "CompileError", "Ignored"]);
const fix = "run pnpm test and check stryker.config.json";

type ReportFailure = Extract<MutantVerdict, { ok: false }>;

function cannotRun(cause: string): ReportFailure {
  return { ok: false, cause: `mutation: could not run: ${cause}` };
}

/** The last ordinary process error. Initial-run claims require attributed records. */
function lastOrdinaryError(output: string): string | undefined {
  const messages = output.split("\n").map((line) => /\bERROR \S+ (.+)/.exec(line)?.[1]);
  return messages.findLast((message) => {
    if (message === undefined) return false;
    const plain = stripVTControlCharacters(message);
    return !initialRunErrors.some((initialError) => plain.includes(initialError));
  });
}

function filesOf(report: string | undefined): Files | undefined {
  let value: unknown;
  try {
    value = JSON.parse(String(report));
  }
  // Stryker disable next-line BlockStatement: equivalent, an empty catch leaves value undefined, which the check below also rejects
  catch {
    return undefined;
  }
  const files = (value as { files?: unknown } | null)?.files;
  return typeof files === "object" && files !== null ? (files as Files) : undefined;
}

/** Stryker's warning for a `mutate` entry it did not read; the entry is the text between the quotes. */
const unreadWarning = /Glob pattern "(.*)" did not result in any files\./g;

/** The `mutate` entries Stryker's output reports it did not read, in its order, as logged. */
function unreadEntries(output: string): string[] {
  return [...output.matchAll(unreadWarning)].map((match) => String(match[1]));
}

const decimal = /^\d+$/;

/** Stryker's mutant ids compared as numbers; an id that is not a decimal integer after every numeric one, by string. */
function compareIds(a: string, b: string): number {
  const numericA = decimal.test(a);
  const numericB = decimal.test(b);
  if (numericA && numericB) return Number(a) - Number(b);
  if (numericA !== numericB) return numericA ? -1 : 1;
  if (a < b) return -1;
  // Stryker disable next-line ConditionalExpression,EqualityOperator: equivalent, Array.prototype.sort reads only whether a comparison is below 0 here: it orders a pair the same for 0 and 1 (checked on V8 with random ids, duplicates included)
  return a > b ? 1 : 0;
}

/** Mutants of one file by start line, then start column, then id. */
function byPosition(a: Mutant, b: Mutant): number {
  const { start: x } = a.location;
  const { start: y } = b.location;
  return x.line - y.line || x.column - y.column || compareIds(a.id, b.id);
}

/** A diagnostic of Stryker's TypeScript checker in a mutant's `statusReason`. */
interface Diagnostic {
  readonly path: string;
  readonly line: number;
  readonly column: number;
  readonly code: string;
}

/** A diagnostic line of Stryker 10.1.1's TypeScript checker (gates/test/mutation-report.test.ts pins the form). */
const diagnosticLine = /^(\S.*)\((\d+),(\d+)\): error TS(\d+): /;

/** The diagnostics of a `statusReason`, in its order; a line not of the diagnostic form (a continuation) is skipped. */
function diagnosticsOf(reason: string | undefined): Diagnostic[] {
  // Stryker disable next-line StringLiteral: equivalent, a missing statusReason read as any other text with no line of the diagnostic form gives no diagnostic either (T025)
  return (reason ?? "").split("\n").flatMap((line) => {
    const match = diagnosticLine.exec(line);
    return match === null ? [] : [{ path: String(match[1]), line: Number(match[2]), column: Number(match[3]), code: String(match[4]) }];
  });
}

/**
 * The checker failure of a changed file (gate gap rule (c)): when its mutants on changed lines are all CompileError,
 * the first diagnostic of the first of them that is in `path`, on a line none of the mutants spans, and in every
 * other mutant's diagnostics (same path, line and code); else undefined. No mutant, or no parsable diagnostic, is none.
 */
function checkerFailure(path: string, mutants: readonly Mutant[]): Diagnostic | undefined {
  if (!mutants.every((mutant) => mutant.status === "CompileError")) return undefined;
  const [first, ...rest] = mutants;
  const same = (a: Diagnostic) => (b: Diagnostic): boolean => a.path === b.path && a.line === b.line && a.code === b.code;
  return diagnosticsOf(first?.statusReason).find(
    (diagnostic) =>
      diagnostic.path === path &&
      mutants.every(({ location: { start, end } }) => diagnostic.line < start.line || diagnostic.line > end.line) &&
      rest.every((mutant) => diagnosticsOf(mutant.statusReason).some(same(diagnostic))),
  );
}

interface ShadowMutant {
  readonly path: string;
  readonly location: Mutant["location"];
  readonly mutatorName: string;
  readonly replacement: string | undefined;
  readonly status: string;
}

interface ShadowTest {
  readonly file: string;
  readonly name: string;
}

interface CompactMutant extends ShadowMutant {
  readonly static: boolean;
  readonly coveredBy: readonly ShadowTest[];
}

function validPosition(position: Mutant["location"]["start"] | null | undefined): boolean {
  return position !== undefined && position !== null &&
    Number.isSafeInteger(position.line) && position.line > 0 &&
    Number.isSafeInteger(position.column) && position.column >= 0;
}

function validShadowMutant(input: unknown): boolean {
  const { id, mutatorName, status, replacement, statusReason, location } = (input ?? {}) as
    Partial<Omit<Mutant, "location">> & { readonly location?: Mutant["location"] | null };
  return typeof id === "string" && typeof mutatorName === "string" && typeof status === "string" &&
    (replacement === undefined || typeof replacement === "string") &&
    (statusReason === undefined || typeof statusReason === "string") &&
    location !== undefined && location !== null &&
    validPosition(location.start) && validPosition(location.end) &&
    location.start.line <= location.end.line;
}

function validShadowReport(files: Files): boolean {
  return !Array.isArray(files) &&
    Object.values(files).every((file) => Array.isArray(file?.mutants) && file.mutants.every(validShadowMutant));
}

/** Record the exact stable identities of completed mutants in the selected ranges. */
export function shadowMutantInventory(run: StrykerRun, changed: readonly RunEntry[]):
  { readonly ok: true; readonly mutants: readonly ShadowMutant[] } | ReportFailure {
  const loaded = readReport(run, true);
  if (!loaded.ok) return loaded;
  const { files } = loaded;
  const verdict = classifyFiles(files, changed);
  if (!verdict.ok) return verdict;
  if (run.exitCode !== 0 && run.exitCode !== 1) {
    return { ok: false, cause: "mutation shadow: Stryker did not complete with a report" };
  }
  const mutants = changed.flatMap(({ path, ranges }) =>
    mutantsOnChanged(files, path, ranges).map(({ location, mutatorName, replacement, status }) =>
      ({ path, location, mutatorName, replacement, status })),
  );
  return { ok: true, mutants };
}

function reportTests(report: string): Map<string, ShadowTest> | undefined {
  const raw = (JSON.parse(report) as { readonly testFiles?: unknown }).testFiles;
  const tests = new Map<string, ShadowTest>();
  if (raw === undefined) return tests;
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  for (const [file, entry] of Object.entries(raw) as [string, { readonly tests?: unknown } | null][]) {
    if (!Array.isArray(entry?.tests)) return undefined;
    for (const value of entry.tests as readonly (Partial<{ id: string; name: string }> | null)[]) {
      if (typeof value?.id !== "string" || typeof value.name !== "string" || tests.has(value.id)) return undefined;
      tests.set(value.id, { file, name: value.name });
    }
  }
  return tests;
}

/** Check the complete raw inventory against effective ranges before recording any mutant. */
export function compactMutantInventory(run: StrykerRun, changed: readonly RunEntry[]):
  { readonly ok: true; readonly mutants: readonly CompactMutant[] } | ReportFailure {
  const loaded = readReport(run, true);
  if (!loaded.ok) return loaded;
  const invalid = { ok: false, cause: "mutation compact shadow: malformed or incomplete coverage report" } as const;
  if (run.report === undefined || (run.exitCode !== 0 && run.exitCode !== 1)) return invalid;
  const tests = reportTests(run.report);
  if (tests === undefined) return invalid;
  const byPath = new Map(changed.map((file) => [file.path, file.ranges]));
  const inventory = new Map<string, CompactMutant[]>();
  for (const [path, file] of Object.entries(loaded.files)) {
    const mutants: CompactMutant[] = [];
    for (const { location, mutatorName, replacement, status, static: staticCoverage, coveredBy } of file?.mutants ?? []) {
      const { start, end } = location;
      if (!byPath.get(path)?.some((range) => start.line >= range.start && end.line <= range.end)) {
        return { ok: false, cause: `mutation compact shadow: mutant outside the effective selection at ${path}:${String(start.line)}` };
      }
      if ((staticCoverage !== undefined && typeof staticCoverage !== "boolean") ||
        (coveredBy !== undefined && !Array.isArray(coveredBy))) return invalid;
      const coverage: ShadowTest[] = [];
      for (const id of (coveredBy ?? []) as readonly unknown[]) {
        if (typeof id !== "string") return invalid;
        const test = tests.get(id);
        if (test === undefined) return invalid;
        coverage.push(test);
      }
      mutants.push({ path, location, mutatorName, replacement, status, static: staticCoverage === true,
        coveredBy: coverage.sort((a, b) => a.file.localeCompare(b.file) || a.name.localeCompare(b.name)) });
    }
    inventory.set(path, mutants);
  }
  return { ok: true, mutants: changed.flatMap(({ path }) => inventory.get(path) ?? []) };
}

function mutantsOnChanged(files: Files, path: string, ranges: ChangedFile["ranges"]): Mutant[] {
  return (files[path]?.mutants ?? []).filter(({ location: { start, end } }) =>
    ranges.some((range) => start.line <= range.end && end.line >= range.start),
  );
}

function readReport(run: StrykerRun, shadow: boolean): { readonly ok: true; readonly files: Files } | ReportFailure {
  const files = filesOf(run.report);
  if (shadow && files !== undefined && !validShadowReport(files)) {
    return { ok: false, cause: "mutation shadow: malformed Stryker mutants" };
  }
  const unread = unreadEntries(run.output);
  if (unread.length > 0) {
    const skipped = "node_modules, .git, .next, .nuxt, .svelte-kit or .stryker-tmp, in any case";
    return cannotRun(
      `Stryker did not read these mutate entries (it skips every file under a folder named ${skipped}): ` +
        `${unread.join(", ")}; move the files out of such a folder`,
    );
  }
  if (run.report === undefined) {
    const cause = run.initialRun === "deadline" ? "initial test run reached its deadline"
      : run.initialRun === "failed tests" ? dryRunFailedSummary
      : run.initialRun === "indeterminate" ? "initial test run cause indeterminate"
      : lastOrdinaryError(run.output) ?? `Stryker exited ${String(run.exitCode)}`;
    return cannotRun(`Stryker wrote no report (${cause}); ${fix}`);
  }
  if (files === undefined) return cannotRun(`the Stryker report is not a JSON object with files; ${fix}`);
  return { ok: true, files };
}

function classifyFiles(files: Files, changed: readonly RunEntry[]): MutantVerdict {
  const findings: Finding[] = [];
  const timeouts: UndecidedMutant[] = [];
  const compileErrors: UndecidedMutant[] = [];
  const zeroEntries: string[] = [];
  let mutants = 0;
  for (const file of changed) {
    const onChanged = mutantsOnChanged(files, file.path, file.ranges);
    if (onChanged.length === 0) zeroEntries.push(file.entry ?? file.path);
    const rejected = checkerFailure(file.path, onChanged);
    if (rejected !== undefined) {
      const { path, line, column, code } = rejected;
      const diagnostic = `${path}(${String(line)},${String(column)}): error TS${code}`;
      return cannotRun(`Stryker's type checker rejects ${file.path} itself, not its mutants: ${diagnostic}; fix that type error (an explicit type often does) and rerun`);
    }
    const undecided = (status: string): UndecidedMutant[] =>
      onChanged
        .filter((mutant) => mutant.status === status)
        .sort(byPosition)
        .map((mutant) => ({
          path: file.path,
          line: mutant.location.start.line,
          mutator: mutant.mutatorName,
          replacement: oneLine(mutant.replacement ?? ""),
        }));
    timeouts.push(...undecided("Timeout"));
    compileErrors.push(...undecided("CompileError"));
    mutants += onChanged.length;
    for (const mutant of onChanged) {
      const { start } = mutant.location;
      if (passing.has(mutant.status)) continue;
      if (!surviving.has(mutant.status)) {
        const where = `${file.path}:${String(start.line)}`;
        return cannotRun(`mutant ${mutant.id} at ${where} has status ${mutant.status}; re-run the mutation gate`);
      }
      findings.push({
        location: { path: file.path, line: start.line },
        gate: "mutation",
        rule: mutant.mutatorName,
        message: oneLine(`${mutant.status}: replaced by ${mutant.replacement ?? ""}`),
      });
    }
  }
  return { ok: true, findings, mutants, timeouts, compileErrors, zeroEntries };
}

export function classifyMutants(run: StrykerRun, changed: readonly RunEntry[]): MutantVerdict {
  const loaded = readReport(run, false);
  return loaded.ok ? classifyFiles(loaded.files, changed) : loaded;
}
