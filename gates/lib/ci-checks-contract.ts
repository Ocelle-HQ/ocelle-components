import type { Finding } from "./findings.ts";
import { ciJobNames, plantHelperJobs, plantJob } from "./registry.ts";
import type { Gate } from "./registry.ts";

export const ciContractPath = "specs/001-repository-foundation/contracts/ci-checks.md";

interface Contract {
  readonly required: ReadonlyMap<string, string>;
  readonly helpers: ReadonlySet<string>;
  readonly gates: number;
  readonly checks: number;
}

/** Hide HTML comments while preserving the source of escaped characters and inline code. */
function visibleInline(line: string): { readonly text: string; readonly commentOpen: boolean } {
  const tokens = /\\[\\`<]|`+|<!--/g;
  let visible = "";
  let start = 0;
  for (let token = tokens.exec(line); token !== null; token = tokens.exec(line)) {
    const marker = token[0];
    if (marker === "<!--") {
      visible += line.slice(start, token.index);
      const end = line.indexOf("-->", tokens.lastIndex);
      if (end === -1) return { text: visible, commentOpen: true };
      start = end + 3;
      tokens.lastIndex = start;
    } else if (marker.startsWith("`")) {
      const after = tokens.lastIndex;
      for (const close of line.slice(after).matchAll(/`+/g)) {
        if (close[0] !== marker) continue;
        tokens.lastIndex = after + close.index + marker.length;
        break;
      }
    }
  }
  return { text: visible + line.slice(start), commentOpen: false };
}

/** Collect source lines in the two visible top-level inventory sections. */
function inventorySections(text: string): ReadonlyMap<string, string[]> {
  const sections = new Map<string, string[]>();
  let section: string[] | undefined;
  let fence: string | undefined;
  let commentOpen = false;
  for (const raw of text.split(/\r?\n/)) {
    if (commentOpen) {
      commentOpen = !raw.includes("-->");
      section?.push("");
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(raw);
    if (fence !== undefined) {
      if (marker?.[1]?.startsWith(fence) === true && marker[2]?.trim() === "") fence = undefined;
      continue;
    }
    if (marker?.[1] !== undefined && (!marker[1].startsWith("`") || marker[2]?.includes("`") === false)) {
      fence = marker[1];
      section?.push("");
      continue;
    }
    if (/^(?: {4}| {0,3}\t)/.test(raw)) {
      section?.push("");
      continue;
    }
    if (/^ {0,3}<!--/.test(raw)) {
      commentOpen = !raw.includes("-->");
      section?.push("");
      continue;
    }
    const inline = visibleInline(raw);
    commentOpen = inline.commentOpen;
    const headingMarker = /^ {0,3}##(?=[ \t]|$)/.exec(raw)?.[0];
    const heading = headingMarker === undefined ? undefined : inline.text.slice(headingMarker.length).trim();
    if (heading === undefined) {
      section?.push(raw);
      continue;
    }
    section = undefined;
    if (heading !== "Required checks" && heading !== "Helper jobs") continue;
    if (sections.has(heading)) throw new Error(`## ${heading} must appear exactly once`);
    section = [];
    sections.set(heading, section);
  }
  return sections;
}

function count(lines: readonly string[], start: number, label: string): number {
  const prefix = `${label}:`;
  const matching = lines.map((line, index) => ({ line: visibleInline(line).text.trim(), index })).filter(({ line }) => line.startsWith(prefix));
  const first = matching[0];
  const token = first?.line.slice(prefix.length);
  const value = token !== undefined && /^[ \t]+(?:0|[1-9]\d*)$/.test(token) ? Number(token) : NaN;
  if (matching.length !== 1 || first === undefined || first.index >= start || !Number.isSafeInteger(value)) {
    throw new Error(`${label} must appear once before the table as a canonical nonnegative decimal integer`);
  }
  return value;
}

/** Split at unescaped source separators, then read the visible text of each cell. */
function cells(line: string, columns: number, section: string): string[] {
  const text = line.trim();
  if (!text.startsWith("|") || !text.endsWith("|")) throw new Error(`${section} table row must have outer pipes`);
  const result: string[] = [];
  let start = 1;
  let escapes = 0;
  for (let cursor = start; cursor < text.length; cursor += 1) {
    const char = text[cursor];
    if (char === "|" && escapes % 2 === 0) {
      result.push(visibleInline(text.slice(start, cursor)).text.trim());
      start = cursor + 1;
    }
    escapes = char === "\\" ? escapes + 1 : 0;
  }
  if (start !== text.length || result.length !== columns) {
    throw new Error(`${section} table row must have ${String(columns)} columns`);
  }
  return result;
}

interface InventoryTable {
  readonly start: number;
  readonly rows: readonly string[][];
}

function table(lines: readonly string[], header: readonly string[], section: string): InventoryTable {
  const start = lines.findIndex((line) => line.trimStart().startsWith("|"));
  const first = lines[start];
  if (first === undefined || !cells(first, header.length, section).every((cell, index) => cell === header[index])) {
    throw new Error(`${section} has no matching table header`);
  }
  const delimiter = lines[start + 1];
  if (delimiter === undefined || !/^\|(?:[ \t]*:?-+:?[ \t]*\|){1,}$/.test(delimiter.trim())
    || delimiter.split("|").length !== header.length + 2) {
    throw new Error(`${section} has a malformed table delimiter`);
  }
  const rows: string[][] = [];
  let index = start + 2;
  for (const line of lines.slice(index)) {
    if (line.trim() === "") break;
    rows.push(cells(line, header.length, section));
    index += 1;
  }
  if (lines.slice(index).some((line) => line.trimStart().startsWith("|"))) throw new Error(`${section} must contain only one inventory table`);
  return { start, rows };
}

function jobId(cell: string | undefined, section: string, known: Set<string>): string {
  const id = /^`([A-Za-z_][A-Za-z0-9_-]*)`$/.exec(cell ?? "")?.[1];
  if (id === undefined) throw new Error(`${section} table row must contain one backtick-delimited workflow job ID`);
  if (known.has(id)) throw new Error(`${section} has duplicate job ID ${id}`);
  known.add(id);
  return id;
}

function parseContract(text: string): Contract {
  const sections = inventorySections(text);
  const checks = sections.get("Required checks");
  const helpers = sections.get("Helper jobs");
  if (checks === undefined) throw new Error("## Required checks must appear exactly once");
  if (helpers === undefined) throw new Error("## Helper jobs must appear exactly once");
  const requiredTable = table(checks, ["Check", "Job id", "Job runs", "Checkout and limits"], "Required checks");
  const helperTable = table(helpers, ["Job id", "Runs", "Checkout and limits"], "Helper jobs");
  const gates = count(checks, requiredTable.start, "Gate IDs");
  const requiredChecks = count(checks, requiredTable.start, "Required check names");
  const ids = new Set<string>();
  const labels = new Set<string>();
  const required = new Map<string, string>();
  for (const [label, cell] of requiredTable.rows) {
    const id = jobId(cell, "Required checks", ids);
    if (label === undefined || label === "" || /[\t\\`*_~[\]<>|]/.test(label)) throw new Error("Required checks table labels must be plain text");
    if (labels.has(label)) throw new Error(`Required checks has duplicate check name ${label}`);
    labels.add(label);
    required.set(id, label);
  }
  return { gates, checks: requiredChecks, required, helpers: new Set(helperTable.rows.map(([cell]) => jobId(cell, "Helper jobs", ids))) };
}

interface ContractInput {
  readonly registry: readonly Gate[];
  readonly workflow: string;
  readonly workflowPath: string;
  readonly contract: string;
  readonly contractPath: string;
}

/** Compare the current Markdown inventory with the registry and its corresponding workflow jobs. */
export function checkCiContract(input: ContractInput): Finding[] {
  const findings: Finding[] = [];
  const report = (path: string, rule: string, message: string): void => {
    findings.push({ location: { path }, gate: "plants", rule, message });
  };
  const { contractPath, workflowPath } = input;
  let contract: Contract;
  try {
    contract = parseContract(input.contract);
  } catch (error) {
    report(contractPath, "invalid-ci-contract", error instanceof Error ? error.message : String(error));
    return findings;
  }

  const expected = new Map(input.registry.map(({ id, check }) => [id, check]));
  expected.set(plantJob, "Plants");
  const helpers = new Set([...input.registry.flatMap(({ helperJobs }) => helperJobs ?? []), ...plantHelperJobs]);
  const names = ciJobNames(input.workflow);
  for (const [id, label] of expected) {
    const documented = contract.required.get(id);
    if (documented === undefined) report(contractPath, "contract-missing-check", `required row for ${id} (${label}) is missing`);
    else if (documented !== label) report(contractPath, "contract-check-name", `${id} is documented as "${documented}", expected "${label}"`);

    const direct = names.get(id) ?? [];
    if (direct.length === 0) report(workflowPath, "ci-check-name", `CI job ${id} has no direct name`);
    else if (direct.length > 1) report(workflowPath, "ci-check-name", `CI job ${id} has multiple direct names`);
    else if (direct[0] === undefined) report(workflowPath, "ci-check-name", `CI job ${id} must have a static name`);
    else if (direct[0] !== label) report(workflowPath, "ci-check-name", `CI job ${id} is named "${direct[0]}", expected "${label}"`);
  }
  for (const id of contract.required.keys()) {
    if (!expected.has(id)) report(contractPath, "contract-extra-check", `required row for ${id} is not registered`);
  }
  for (const id of helpers) {
    if (!contract.helpers.has(id)) report(contractPath, "contract-missing-helper", `helper row for ${id} is missing`);
    if (!names.has(id)) report(workflowPath, "no-ci-helper", `declared helper ${id} has no CI job`);
  }
  for (const id of contract.helpers) {
    if (!helpers.has(id)) report(contractPath, "contract-extra-helper", `helper row for ${id} is not declared`);
  }
  if (contract.gates !== input.registry.length) {
    report(contractPath, "contract-gate-count", `Gate IDs is ${String(contract.gates)}, expected ${String(input.registry.length)}`);
  }
  if (contract.checks !== expected.size) {
    report(contractPath, "contract-required-count", `Required check names is ${String(contract.checks)}, expected ${String(expected.size)}`);
  }
  return findings;
}
