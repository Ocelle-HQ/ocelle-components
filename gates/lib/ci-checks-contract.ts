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

function createMarkdownGrammar() {
  return {
    blankLine: /^[ \t]*$/,
    tableLine: /^ {0,3}\|/,
    atxHeading: /^ {0,3}(#{1,6})(?=[ \t]|$)/,
    otherBlockLine: /^ {0,3}(?:[>|]|=+[ \t]*$|(?:-[ \t]*){3,}$|(?:\*[ \t]*){3,}$|(?:_[ \t]*){3,}$)/,
  };
}

function createHtmlBlockTags(): ReadonlySet<string> {
  return new Set([
    "address", "article", "aside", "base", "basefont", "blockquote", "body", "caption", "center", "col", "colgroup",
    "dd", "details", "dialog", "dir", "div", "dl", "dt", "fieldset", "figcaption", "figure", "footer", "form", "frame",
    "frameset", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hr", "html", "iframe", "legend", "li", "link",
    "main", "menu", "menuitem", "nav", "noframes", "ol", "optgroup", "option", "p", "param", "search", "section",
    "summary", "table", "tbody", "td", "tfoot", "th", "thead", "title", "tr", "track", "ul",
  ]);
}

type MarkdownGrammar = ReturnType<typeof createMarkdownGrammar>;

function trimMarkdownSpace(text: string): string {
  return text.replace(/^[ \t]+|[ \t]+$/g, "");
}

const htmlName = "[A-Za-z][A-Za-z0-9-]*";
const htmlAttribute = "[A-Za-z_:][A-Za-z0-9_.:-]*(?:[ \\t]*=[ \\t]*(?:\"[^\"]*\"|'[^']*'|[^ \\t\"'=<>`]+))?";
const standaloneHtmlTag = new RegExp(`^ {0,3}(?:</${htmlName}[ \\t]*>|<${htmlName}(?:[ \\t]+${htmlAttribute})*[ \\t]*/?>)[ \\t]*$`);

/** Hide HTML comments while preserving the source of escaped characters and inline code. */
function visibleInline(line: string): { readonly text: string; readonly commentOpen: boolean } {
  const tokens = /\\[\\`<]|`+|<!--/g;
  let visible = "";
  let start = 0;
  for (let token = tokens.exec(line); token !== null; token = tokens.exec(line)) {
    const marker = token[0];
    switch (marker[0]) {
      case "<": {
        visible += line.slice(start, token.index);
        const end = line.indexOf("-->", tokens.lastIndex);
        if (end === -1) return { text: visible, commentOpen: true };
        start = end + 3;
        tokens.lastIndex = start;
        break;
      }
      case "`": {
        const after = tokens.lastIndex;
        for (const close of line.slice(after).matchAll(/`+/g)) {
          if (close[0] !== marker) continue;
          tokens.lastIndex = after + close.index + marker.length;
          break;
        }
        break;
      }
    }
  }
  return { text: visible + line.slice(start), commentOpen: false };
}

/** Collect source lines in the two visible top-level inventory sections. */
const fenceMarker = /^ {0,3}(`{3,}|~{3,})/;

function inventorySections(text: string, { atxHeading, blankLine, otherBlockLine }: MarkdownGrammar): ReadonlyMap<string, string[]> {
  const htmlBlockTags = createHtmlBlockTags();

  /** GFM raw blocks can hide Markdown headings and tables even when their source text is unchanged. */
  function htmlBlockEnd(line: string, inParagraph: boolean): RegExp | undefined {
    const rawText = /^ {0,3}<(pre|script|style|textarea)(?=[ \t>]|$)/i.exec(line)?.[1];
    if (rawText !== undefined) return new RegExp(`</${rawText}>`, "i");
    if (/^ {0,3}<!--/.test(line)) return /-->/;
    if (/^ {0,3}<\?/.test(line)) return /\?>/;
    if (/^ {0,3}<![A-Z]/.test(line)) return />/;
    if (/^ {0,3}<!\[CDATA\[/.test(line)) return /\]\]>/;
    const blockTag = /^ {0,3}<\/?([A-Za-z][A-Za-z0-9-]*)(?=[ \t]|\/?>|$)/.exec(line)?.[1]?.toLowerCase();
    if (blockTag !== undefined && htmlBlockTags.has(blockTag)) return blankLine;
    if (!inParagraph && standaloneHtmlTag.test(line)) return blankLine;
    return undefined;
  }

  const sections = new Map<string, string[]>();
  let section: string[] | undefined;
  let fence: string | undefined;
  let commentOpen = false;
  let rawHtmlEnd: RegExp | undefined;
  let inParagraph = false;
  for (const raw of text.split(/\r?\n/)) {
    if (rawHtmlEnd !== undefined) {
      if (rawHtmlEnd.test(raw)) rawHtmlEnd = undefined;
      continue;
    }
    if (commentOpen) {
      commentOpen = !raw.includes("-->");
      section?.push("");
      continue;
    }
    const marker = fenceMarker.exec(raw) as [prefix: string, run: string] | null;
    if (marker !== null) {
      const [prefix, run] = marker;
      const info = raw.slice(prefix.length);
      const delimiter = run[0];
      if (fence !== undefined) {
        if (delimiter === fence[0] && run.length >= fence.length && blankLine.test(info)) fence = undefined;
        continue;
      }
      if (delimiter !== "`" || !info.includes("`")) {
        fence = run;
        inParagraph = false;
        section?.push("");
        continue;
      }
    }
    if (fence !== undefined) continue;
    if (/^(?: {4}| {0,3}\t)/.test(raw)) {
      section?.push("");
      continue;
    }
    const htmlEnd = htmlBlockEnd(raw, inParagraph);
    if (htmlEnd !== undefined) {
      if (!htmlEnd.test(raw)) rawHtmlEnd = htmlEnd;
      inParagraph = false;
      section?.push("");
      continue;
    }
    const inline = visibleInline(raw);
    commentOpen = inline.commentOpen;
    const headingMarker = atxHeading.exec(raw);
    inParagraph = headingMarker === null && !blankLine.test(raw) && !otherBlockLine.test(raw);
    const heading = headingMarker?.[1] === "##"
      ? trimMarkdownSpace(inline.text.slice(headingMarker[0].length))
      : undefined;
    if (heading === undefined) {
      section?.push(raw);
      continue;
    }
    section = undefined;
    if (heading !== "Required checks" && heading !== "Helper jobs") continue;
    if (sections.has(heading)) throw new Error(`## ${heading} must appear exactly once`);
    // Stryker disable next-line ArrayDeclaration: equivalent, the replacement adds only leading prose and shifts both count and header positions equally
    section = [];
    sections.set(heading, section);
  }
  return sections;
}

function count(lines: readonly string[], start: number, label: string): number {
  const prefix = `${label}:`;
  const visible = lines.map((line) => trimMarkdownSpace(visibleInline(line).text));
  const matching = visible.filter((line) => line.startsWith(prefix));
  const first = matching[0];
  const token = first?.slice(prefix.length);
  const value = token !== undefined && /^[ \t]+(?:0|[1-9]\d*)$/.test(token) ? Number(token) : NaN;
  if (matching.length !== 1 || !visible.slice(0, start).some((line) => line === first) || !Number.isSafeInteger(value)) {
    throw new Error(`${label} must appear once before the table as a canonical nonnegative decimal integer`);
  }
  return value;
}

/** Split at unescaped source separators, then read the visible text of each cell. */
function cells(line: string, columns: number, section: string): string[] {
  const text = trimMarkdownSpace(line);
  if (!text.startsWith("|") || !text.endsWith("|")) throw new Error(`${section} table row must have outer pipes`);
  const result: string[] = [];
  let start = 1;
  let escapeParity = 0;
  for (let cursor = start; cursor !== text.length; cursor += 1) {
    const char = text[cursor];
    if (char === "|" && escapeParity === 0) {
      result.push(visibleInline(text.slice(start, cursor)).text.trim());
      start = cursor + 1;
    }
    escapeParity = char === "\\" ? 1 - escapeParity : 0;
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

/** A later GFM table can omit either outer pipe even though the inventory itself requires both. */
function hasOptionalPipeTable(header: string, delimiter: string | undefined, atxHeading: RegExp): boolean {
  if (delimiter === undefined) return false;
  const heading = trimMarkdownSpace(header);
  if (atxHeading.test(heading) || /^(?:>|[-+*][ \t]|\d{1,9}[.)][ \t])/.test(heading)) return false;
  const pipes = [...heading.matchAll(/\\.|\|/gs)].filter(([token]) => token === "|");
  const lastPipe = pipes.at(-1);
  if (lastPipe === undefined) return false;
  // The existing pipe-led check handles a leading pipe on either line.
  const columns = pipes.length + Number(lastPipe.index !== heading.length - 1);
  const rule = trimMarkdownSpace(delimiter);
  // A bare dashed underline makes a Setext heading instead of a one-column table.
  if (/^-+$/.test(rule)) return false;
  const fields = rule.replace(/\|$/, "").split("|");
  return fields.length === columns && fields.every((field) => /^[ \t]*:?-+:?[ \t]*$/.test(field));
}

function table(lines: readonly string[], header: readonly string[], section: string, grammar: MarkdownGrammar): InventoryTable {
  const { tableLine, blankLine, atxHeading } = grammar;
  const start = lines.findIndex((line) => tableLine.test(line));
  const first = lines[start];
  if (first === undefined || !cells(first, header.length, section).every((cell, index) => cell === header[index])) {
    throw new Error(`${section} has no matching table header`);
  }
  const delimiter = lines[start + 1];
  if (delimiter === undefined || !/^ {0,3}\|(?:[ \t]*:?-+:?[ \t]*\|)+[ \t]*$/.test(delimiter)
    || delimiter.split("|").length !== header.length + 2) {
    throw new Error(`${section} has a malformed table delimiter`);
  }
  const rows: string[][] = [];
  let index = start + 2;
  for (const line of lines.slice(index)) {
    if (blankLine.test(line)) break;
    rows.push(cells(line, header.length, section));
    index += 1;
  }
  if (lines.slice(index).some((line, i, tail) => tableLine.test(line) || hasOptionalPipeTable(line, tail[i + 1], atxHeading))) {
    throw new Error(`${section} must contain only one inventory table`);
  }
  return { start, rows };
}

function jobId(cell: string | undefined, section: string, known: Set<string>): string {
  const id = /^`([A-Za-z_][A-Za-z0-9_-]*)`$/.exec(String(cell))?.[1];
  if (id === undefined) throw new Error(`${section} table row must contain one backtick-delimited workflow job ID`);
  if (known.has(id)) throw new Error(`${section} has duplicate job ID ${id}`);
  known.add(id);
  return id;
}

function parseContract(text: string): Contract {
  if (/\r(?!\n)/.test(text)) throw new Error("CI contract contains a bare carriage return. Use LF or CRLF");
  const grammar = createMarkdownGrammar();
  const sections = inventorySections(text, grammar);
  const checks = sections.get("Required checks");
  const helpers = sections.get("Helper jobs");
  if (checks === undefined) throw new Error("## Required checks must appear exactly once");
  if (helpers === undefined) throw new Error("## Helper jobs must appear exactly once");
  const requiredTable = table(checks, ["Check", "Job id", "Job runs", "Checkout and limits"], "Required checks", grammar);
  const helperTable = table(helpers, ["Job id", "Runs", "Checkout and limits"], "Helper jobs", grammar);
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
