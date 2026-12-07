import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { checkCiContract, ciContractPath } from "../lib/ci-checks-contract.ts";
import type { Gate } from "../lib/registry.ts";

const registry = JSON.parse(readFileSync(new URL("fixtures/registry/gates.json", import.meta.url), "utf8")) as Gate[];
const workflow = readFileSync(new URL("fixtures/registry/ci.yml", import.meta.url), "utf8");
const contract = readFileSync(new URL("fixtures/registry/ci-checks.md", import.meta.url), "utf8");
const workflowPath = ".github/workflows/ci.yml";
const section = "## Helper jobs";
const duplicate = [{ location: { path: ciContractPath }, gate: "plants", rule: "invalid-ci-contract", message: "Required checks must contain only one inventory table" }];

it.each([
  { title: "missing edges", lines: ["A | B", ":--- | ---:"], finding: duplicate },
  { title: "trailing edges", lines: ["A | B |", ":---:\t |\t--- |"], finding: duplicate },
  { title: "a one-column aligned table", lines: ["A |", ":---:"], finding: duplicate },
  { title: "an escaped trailing pipe inside a cell", lines: ["A | B\\|", "--- | ---"], finding: duplicate },
  { title: "an even run of escapes before a separator", lines: ["A \\\\| B", "--- | ---"], finding: duplicate },
  { title: "a Setext heading", lines: ["A |", "---"], finding: [] },
  { title: "a caption with no separator", lines: ["A", ":---:"], finding: [] },
  { title: "pipe prose at the end of the section", lines: ["A | B"], finding: [] },
  { title: "a different number of cells", lines: ["A | B", "--- | --- | ---"], finding: [] },
  { title: "an escaped pipe with a different number of cells", lines: ["A \\| B | C", "--- | --- | ---"], finding: [] },
  { title: "an invalid alignment cell", lines: ["A | B", ":---: | marker"], finding: [] },
  { title: "text before the delimiter dashes", lines: ["A | B", "word--- | ---"], finding: [] },
  { title: "a delimiter containing non-ASCII padding", lines: ["A | B", "---\u00a0 | ---"], finding: [] },
  { title: "a heading containing a pipe", lines: ["### A | B", "--- | ---"], finding: [] },
  { title: "a list item containing a pipe", lines: ["- A | B", "--- | ---"], finding: [] },
  { title: "an ordered list with a two-digit marker", lines: ["23. A | B", "--- | ---"], finding: [] },
  { title: "a heading cell with an internal greater-than sign", lines: ["A > B | C", "--- | ---"], finding: duplicate },
  { title: "a word mistaken for an ordered list number", lines: ["Example. A | B", "--- | ---"], finding: duplicate },
  { title: "a colon after a heading cell's number", lines: ["2: A | B", "--- | ---"], finding: duplicate },
  { title: "a period without list-marker whitespace", lines: ["2.A | B", "--- | ---"], finding: duplicate },
] as const)("classifies $title after the canonical required inventory", ({ lines, finding }) => {
  const edited = contract.replace(section, `${lines.join("\n")}\n${section}`);
  expect(checkCiContract({ registry, workflow, workflowPath, contract: edited, contractPath: ciContractPath })).toEqual(finding);
});

const required = "## Required checks";
const requiredHeader = "| Check | Job id | Job runs | Checkout and limits |";
const requiredRule = "| :--- | :---: | ---: | --- |";
const typecheckRow = "| Typecheck | `typecheck` | Describe the command | |";
const extraTable = ["A | B", "--- | ---", "X | Y"];

function check(edited: string, ci = workflow) {
  return checkCiContract({ registry, workflow: ci, workflowPath, contract: edited, contractPath: ciContractPath });
}

function invalid(message: string) {
  return [{ location: { path: ciContractPath }, gate: "plants", rule: "invalid-ci-contract", message }];
}

function afterRequired(lines: readonly string[]): string {
  return contract.replace(section, `${lines.join("\n")}\n\n${section}`);
}

it.each([
  { name: "raw text with a case-insensitive end", open: "<PRE class=example>", close: "</pRe>" },
  { name: "raw text starting with only a tag name", open: "<textarea", close: "</textarea>" },
  { name: "a raw HTML comment", open: "<!-- A block example", close: "-->" },
  { name: "a processing instruction", open: "<?example", close: "?>" },
  { name: "a declaration", open: "<!EXAMPLE", close: ">" },
  { name: "CDATA", open: "<![CDATA[", close: "]]>" },
  { name: "an ordinary HTML opening tag", open: "<DiV class=example>", close: "" },
  { name: "an ordinary HTML closing tag", open: "</div>", close: "" },
  { name: "an ordinary HTML tag without a delimiter on the first line", open: "<section", close: "" },
  { name: "an ordinary HTML tag followed immediately by its closing angle", open: "<section>", close: "" },
  { name: "a standalone custom tag", open: '<docs-sample title="example">', close: "" },
  { name: "a standalone closing custom tag", open: "</docs-sample>", close: "" },
] as const)("hides an inventory inside $name and exposes the following table", ({ open, close }) => {
  const hidden = [open, required, ...extraTable, close, ""];
  expect(check(afterRequired(hidden))).toEqual([]);
  expect(check(afterRequired([...hidden, ...extraTable]))).toEqual(duplicate);
});

it.each([
  { name: "a processing marker inside ordinary text", text: "A <?example marker mentioned in prose" },
  { name: "a declaration marker inside ordinary text", text: "A <!EXAMPLE marker mentioned in prose" },
  { name: "a CDATA marker inside ordinary text", text: "A <![CDATA[ marker mentioned in prose" },
  { name: "a known HTML tag inside ordinary text", text: "A <section> marker mentioned in prose" },
  { name: "a raw text tag with additional letters", text: "<prelude> is a custom tag in this paragraph" },
  { name: "a custom tag continuing a paragraph", text: "A paragraph is open\n<docs-sample>" },
] as const)("keeps the next heading visible after $name", ({ text }) => {
  expect(check(afterRequired([text, required]))).toEqual(invalid("## Required checks must appear exactly once"));
});

it.each([
  { name: "a blank line", preceding: ["Ordinary prose", ""] },
  { name: "an ATX heading", preceding: ["### Example"] },
  { name: "a block quote", preceding: ["> Example"] },
  { name: "a thematic rule", preceding: ["* * *"] },
  { name: "a raw text block", preceding: ["<pre>", "</pre>"] },
  { name: "a fenced example", preceding: ["~~~~", "A sample", "~~~~"] },
] as const)("recognizes a standalone HTML block after $name", ({ preceding }) => {
  expect(check(afterRequired([...preceding, "<docs-sample>", required, ""]))).toEqual([]);
});

it.each<readonly [line: string, description: string]>([
  ["    Gate IDs: 999", "four spaces"],
  ["\tGate IDs: 999", "a tab"],
  ["  \tGate IDs: 999", "spaces followed by a tab"],
] as const)("keeps an indented count out of the live inventory with %s (%s)", (line) => {
  expect(check(contract.replace("Gate IDs: 18", `${line}\n\nGate IDs: 18`))).toEqual([]);
});

it.each([
  { open: "~~~~md", inner: ["~~~", required, "~~~~ suffix", required], close: "~~~~~\t" },
  { open: "```md", inner: ["~~~", required, "``` suffix", required], close: "````  " },
] as const)("ignores lookalike headings before a valid closing fence for $open", ({ open, inner, close }) => {
  expect(check(afterRequired([open, ...inner, close]))).toEqual([]);
  expect(check(afterRequired([open, ...inner, close, "", ...extraTable]))).toEqual(duplicate);
});

it.each(["A mid-line ~~~ marker", "```info`code", "    ~~~"])("leaves a later heading visible after the non-fence %s", (text) => {
  expect(check(afterRequired([text, required]))).toEqual(invalid("## Required checks must appear exactly once"));
});

it.each(["<!-- Note -->", "<?example?>", "<!EXAMPLE>", "<![CDATA[example]]>", "<pre>example</pre>", "    An example", "~~~\n~~~"])(
  "ends the canonical table before the block %s without reading it as an extra row",
  (block) => {
    const edited = contract.replace(`\n\n${section}`, `\n${block}\n\n${section}`);
    expect(check(edited)).toEqual([]);
  },
);

it.each(["A ``<!-- literal -->`` example", "A `` ` <!-- literal `` example", "A `` an <!-- example `` with trailing prose"])(
  "leaves a subsequent inventory visible after literal inline code in %s",
  (text) => {
    expect(check(afterRequired([text, "", ...extraTable, "-->"]))).toEqual(duplicate);
  },
);

it("keeps an unclosed inline comment hidden until its actual later terminator", () => {
  expect(check(afterRequired(["x<!--", required, ...extraTable, "-->"]))).toEqual([]);
  expect(check(afterRequired(["x<!--", required, ...extraTable, "-->", "", ...extraTable]))).toEqual(duplicate);
});

it("keeps subsequent comments active after equal-length inline code and inert after an escaped less-than sign", () => {
  const hidden = ["A ``example text``<!--", required, "-->"];
  expect(check(afterRequired(hidden))).toEqual([]);
  expect(check(afterRequired(["A \\<!-- escape", required]))).toEqual(invalid("## Required checks must appear exactly once"));
});

it.each([
  { token: "\t 18", finding: [] },
  { token: " 123", finding: [{ location: { path: ciContractPath }, gate: "plants", rule: "contract-gate-count", message: "Gate IDs is 123, expected 18" }] },
  { token: " 0", finding: [{ location: { path: ciContractPath }, gate: "plants", rule: "contract-gate-count", message: "Gate IDs is 0, expected 18" }] },
  ...[" +18", " -18", "018", " 018", "\u00a0 18", " prefix 18", " 18 extra", " 9007199254740992"].map((token) => ({
    token, finding: invalid("Gate IDs must appear once before the table as a canonical nonnegative decimal integer"),
  })),
])("checks the exact spelling and value of a gate count with token $token", ({ token, finding }) => {
  expect(check(contract.replace("Gate IDs: 18", `Gate IDs:${token}`))).toEqual(finding);
});

it("requires the count before the visible canonical table", () => {
  const edited = contract.replace("Gate IDs: 18\n", "").replace(section, `Gate IDs: 18\n\n${section}`);
  expect(check(edited)).toEqual(invalid("Gate IDs must appear once before the table as a canonical nonnegative decimal integer"));
});

it("uses exactly the two named level-two sections and detects duplicates", () => {
  expect(check(`${contract}\n\n## Other notes\n\n${requiredHeader}\n${requiredRule}\n\n## Other notes\n\nAnother explanation.\n`)).toEqual([]);
  expect(check(afterRequired([required]))).toEqual(invalid("## Required checks must appear exactly once"));
  expect(check(`${contract}\n\n${section}\n`)).toEqual(invalid("## Helper jobs must appear exactly once"));
  expect(check(contract.replace(required, "### Required checks"))).toEqual(invalid("## Required checks must appear exactly once"));
  expect(check(contract.replace(section, "## General helpers"))).toEqual(invalid("## Helper jobs must appear exactly once"));
});

it.each([
  { row: "| Typecheck | `typecheck` | A \\| B \\| C | |", finding: [] },
  { row: "| Typecheck | `typecheck` | A \\\\| B | |", finding: invalid("Required checks table row must have 4 columns") },
  { row: "| Typecheck | `typecheck` | A \\\\\\| B | |", finding: [] },
  { row: "| Typecheck | `typecheck` | A | \\|", finding: invalid("Required checks table row must have 4 columns") },
  { row: "| Typecheck | `typecheck` | Describe the command |", finding: invalid("Required checks table row must have 4 columns") },
  { row: "| Typecheck | `typecheck` | Describe the command |  ", finding: invalid("Required checks table row must have 4 columns") },
  { row: "| Typecheck | `typecheck` | Describe the command", finding: invalid("Required checks table row must have outer pipes") },
  { row: "Typecheck | `typecheck` | Describe the command | |", finding: invalid("Required checks table row must have outer pipes") },
] as const)("uses the exact outer pipes and source escape parity in $row", ({ row, finding }) => {
  expect(check(contract.replace(typecheckRow, row))).toEqual(finding);
});

it.each([
  { line: "|:---|:---:|---:|---|", finding: [] },
  { line: "   |\t:---  |  :---: \t|---:|---\t|\t", finding: [] },
  ...["word |---|---|---|---|", "|---|---|---|---| tail", "|---|---|---|--- |\u00a0", "|---|---|---|"].map((line) => ({
    line, finding: invalid("Required checks has a malformed table delimiter"),
  })),
])("uses raw ASCII delimiter syntax in $line", ({ line, finding }) => {
  expect(check(contract.replace(requiredRule, line))).toEqual(finding);
});

it.each(["`typecheck` literal", "prefix `typecheck`", "`typecheck` `other`"])("rejects an extra token around the required job ID %s", (id) => {
  expect(check(contract.replace("`typecheck`", id))).toEqual(invalid("Required checks table row must contain one backtick-delimited workflow job ID"));
});

it.each(["", "**Typecheck**", "Typecheck\tname"])("requires a nonempty plain-text display label for %j", (label) => {
  expect(check(contract.replace(typecheckRow, typecheckRow.replace("Typecheck", label)))).toEqual(invalid("Required checks table labels must be plain text"));
});

it("keeps separate syntax diagnostics for the two inventory tables and supports CRLF", () => {
  expect(check(contract.replaceAll("\n", "\r\n"))).toEqual([]);
  expect(check(contract.replace("Gate IDs: 18", "Gate IDs:\r18"))).toEqual(invalid("CI contract contains a bare carriage return. Use LF or CRLF"));
  expect(check(contract.replace(requiredHeader, "| Different | Job id | Job runs | Checkout and limits |"))).toEqual(invalid("Required checks has no matching table header"));
  expect(check(contract.replace("| Job id | Runs | Checkout and limits |", "| Different | Runs | Checkout and limits |"))).toEqual(invalid("Helper jobs has no matching table header"));
  expect(check(contract.replace("`mutation-plan`", "prefix `mutation-plan`"))).toEqual(invalid("Helper jobs table row must contain one backtick-delimited workflow job ID"));
});

it("reports the missing actual workflow job name through the contract comparison", () => {
  const ci = workflow.replace("  typecheck:\n", "  unrelated-typecheck:\n");
  expect(check(contract, ci)).toEqual([{ location: { path: workflowPath }, gate: "plants", rule: "ci-check-name", message: "CI job typecheck has no direct name" }]);
});

it.each(["<div class=example>", "<section>"])("allows the ordinary HTML block %s to interrupt a paragraph", (open) => {
  expect(check(afterRequired(["An ordinary paragraph", open, required, ""]))).toEqual([]);
});

const inventoryParagraph = "This paragraph introduces an example inventory.";

it.each([
  "address", "article", "aside", "base", "basefont", "blockquote", "body", "caption", "center", "col", "colgroup",
  "dd", "details", "dialog", "dir", "div", "dl", "dt", "fieldset", "figcaption", "figure", "footer", "form", "frame",
  "frameset", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hr", "html", "iframe", "legend", "li", "link",
  "main", "menu", "menuitem", "nav", "noframes", "ol", "optgroup", "option", "p", "param", "search", "section",
  "summary", "table", "tbody", "td", "tfoot", "th", "thead", "title", "tr", "track", "ul",
])("lets the type 6 tag <%s> interrupt a paragraph and hide the example heading", (tag) => {
  expect(check(afterRequired([inventoryParagraph, `<${tag}>`, required, ""]))).toEqual([]);
});

it.each([
  '<TaBlE class="sample">',
  "  </SeArCh\t>",
  "   <Hr/>",
  "<SeCtIoN",
])("allows the type 6 spelling %j to interrupt a paragraph", (tag) => {
  expect(check(afterRequired([inventoryParagraph, tag, required, ""]))).toEqual([]);
});

it.each([
  { known: "<table>", custom: "<table-row>", incomplete: "<table-row" },
  { known: "<search>", custom: "<search-panel>", incomplete: "<search-panel" },
])("distinguishes $known from the generic standalone tag $custom", ({ known, custom, incomplete }) => {
  const duplicateHeading = invalid("## Required checks must appear exactly once");
  expect(check(afterRequired([inventoryParagraph, known, required, ""]))).toEqual([]);
  expect(check(afterRequired([inventoryParagraph, custom, required, ""]))).toEqual(duplicateHeading);
  expect(check(afterRequired([inventoryParagraph, "", custom, required, ""]))).toEqual([]);
  expect(check(afterRequired([inventoryParagraph, "", incomplete, required, ""]))).toEqual(duplicateHeading);
});

it("resumes the visible inventory after the blank line ending a type 6 block", () => {
  const block = [inventoryParagraph, "<table>", required, ""];
  expect(check(afterRequired(block))).toEqual([]);
  expect(check(afterRequired([...block, required]))).toEqual(invalid("## Required checks must appear exactly once"));
});

it("recognizes a standalone custom HTML block at the start of the document", () => {
  expect(check(`<docs-sample>\n${required}\n\n${contract}`)).toEqual([]);
});

it("allows a backtick in the info string of a tilde fence", () => {
  expect(check(afterRequired(["~~~~info`code", required, "~~~~"]))).toEqual([]);
});

it("ends the table at an inline comment that continues onto the next line", () => {
  const lastRow = "| Plants | `plants` | Describe the command | |";
  const edited = contract.replace(lastRow, "| Plants | `plants` | Describe the command <!-- | |\nContinued comment\n-->");
  expect(check(edited)).toEqual([]);
});

it("recognizes an inline comment between separate backtick runs", () => {
  expect(check(afterRequired(["A `` long inline text `` <!-- comment `` suffix", required, "-->"]))).toEqual([]);
});

it.each([
  { name: "a Unicode line separator", separator: "\u2028" },
  { name: "a Unicode paragraph separator", separator: "\u2029" },
])("hides a fenced heading when its info string contains $name", ({ separator }) => {
  expect(check(afterRequired([`~~~~info${separator}tail`, required, "~~~~"]))).toEqual([]);
});

it.each([
  {
    name: "accepts a closed cell with escaped pipe",
    row: "| Typecheck | `typecheck` | Describe the command | Checkout \\| setup |",
    finding: [],
  },
  {
    name: "rejects escaped pipe after four cells",
    row: `${typecheckRow} Checkout \\|`,
    finding: invalid("Required checks table row must have 4 columns"),
  },
  {
    name: "rejects a fifth structurally closed cell",
    row: `${typecheckRow} Checkout |`,
    finding: invalid("Required checks table row must have 4 columns"),
  },
] as const)("$name", ({ row, finding }) => {
  const edited = contract.replace(typecheckRow, row);
  expect(check(edited)).toEqual(finding);
});

it("resumes visible headings after an ASCII blank line in an HTML block", () => {
  const block = (boundary: string) => afterRequired(["<table>", required, boundary, required]);
  expect(check(block(" \t "))).toEqual(invalid("## Required checks must appear exactly once"));
  expect(check(block("\u00a0"))).toEqual([]);
});

it("accepts ASCII padding on a closing fence and keeps a text suffix inside the fence", () => {
  const block = (suffix: string) => afterRequired(["~~~text", `~~~${suffix}`, required, "~~~"]);
  expect(check(block(" \t "))).toEqual(invalid("## Required checks must appear exactly once"));
  expect(check(block(" \t example"))).toEqual([]);
});

it.each([
  { inventory: "Required checks", nextHeading: section, row: typecheckRow },
  { inventory: "Helper jobs", nextHeading: "## Historical notes", row: "| `plants-shard` | Describe the command | |" },
])("ends the $inventory body at an ASCII blank line before a later inventory", ({ inventory, nextHeading, row }) => {
  const withEmbeddedSpace = contract.replace(row, row.replace("Describe the command", "Describe \t the command"));
  const afterBody = (boundary: string) => withEmbeddedSpace.replace(`\n\n${nextHeading}`, `\n${boundary}\n${extraTable.join("\n")}\n\n${nextHeading}`);
  expect(check(withEmbeddedSpace)).toEqual([]);
  expect(check(afterBody("   "))).toEqual(invalid(`${inventory} must contain only one inventory table`));
  expect(check(afterBody("   \u00a0"))).toEqual(invalid(`${inventory} table row must have outer pipes`));
});

it("finds the required table header after ordinary prose containing a pipe", () => {
  const withProse = (line: string) => contract.replace(requiredHeader, `${line}\n   ${requiredHeader}`);
  expect(check(withProse("Worker names | deployment roles are described below."))).toEqual([]);
  expect(check(withProse("   | Worker | Deployment role |"))).toEqual(invalid("Required checks table row must have 4 columns"));
});

it("distinguishes a three-space inventory table from a four-space code example", () => {
  const helperHeader = "| Job id | Runs | Checkout and limits |";
  const subsequent = (lines: readonly string[]) => check(afterRequired(lines)
    .replace(requiredHeader, ` ${requiredHeader}`).replace(helperHeader, ` ${helperHeader}`));
  const example = ["| Worker | Limit |", "| :--- | ---: |"];
  expect(subsequent(example.map((line) => `   ${line}`))).toEqual(duplicate);
  expect(subsequent(example.map((line) => `    ${line}`))).toEqual([]);
  expect(subsequent(["Worker | Limit", ":--- | ---:"])).toEqual(duplicate);
  expect(subsequent(["Worker | Limit", ":--- | limit"])).toEqual([]);
});

it("opens the required inventory only at a level-two heading with ASCII separation", () => {
  const finding = invalid("## Required checks must appear exactly once");
  expect(check(contract.replace(required, "   ##\tRequired checks"))).toEqual([]);
  expect(check(contract.replace(required, "   ##Required checks"))).toEqual(finding);
  expect(check(contract.replace(required, "   ###\tRequired checks"))).toEqual(finding);
});

it("keeps a mid-line hash marker in prose before the required inventory", () => {
  const beforeHeader = (line: string) => contract.replace(requiredHeader, `${line}\n${requiredHeader}`);
  expect(check(beforeHeader("The guide uses ## for its examples."))).toEqual([]);
  expect(check(beforeHeader("## Notes for examples"))).toEqual(invalid("Required checks has no matching table header"));
});

function afterNotes(lines: readonly string[], heading: string): string {
  return [contract, "", inventoryParagraph, ...lines, "<build-sample>", heading, ""].join("\n");
}

it("ends a paragraph at an empty six-marker heading before standalone HTML", () => {
  expect(check(afterNotes(["######"], required))).toEqual([]);
  expect(check(afterNotes(["#######"], required))).toEqual(invalid("## Required checks must appear exactly once"));
});

it("distinguishes a heading and a block quote from optional-pipe table headers", () => {
  expect(check(afterRequired(["### Worker | Limit", "--- | ---"]))).toEqual([]);
  expect(check(afterRequired(["###Worker | Limit", "--- | ---"]))).toEqual(duplicate);
  expect(check(afterRequired(["> Worker | Limit", "--- | ---"]))).toEqual([]);
  expect(check(afterRequired(["Worker > Limit | Notes", "--- | ---"]))).toEqual(duplicate);
});

it("lets a block quote or table end a paragraph before standalone HTML", () => {
  const finding = invalid("## Helper jobs must appear exactly once");
  expect(check(afterNotes(["   > Example"], section))).toEqual([]);
  expect(check(afterNotes(["    > Example"], section))).toEqual(finding);
  expect(check(afterNotes(["A > Example"], section))).toEqual(finding);
  expect(check(afterNotes(["", "| Worker | Limit |", "| --- | --- |"], section))).toEqual([]);
  expect(check(afterNotes(["", "Worker | Limit"], section))).toEqual(finding);
});

it.each([
  { name: "a Setext underline", delimiter: "==\t ", prose: "==Example" },
  { name: "a dash thematic break", delimiter: "-- - \t", prose: "-- - Example" },
  { name: "an asterisk thematic break", delimiter: "*** \t", prose: "*** Example" },
  { name: "an underscore thematic break", delimiter: "___ \t", prose: "___ Example" },
])("opens standalone HTML after $name and keeps a text suffix visible", ({ delimiter, prose }) => {
  expect(check(afterNotes([delimiter], required))).toEqual([]);
  expect(check(afterNotes([prose], required))).toEqual(invalid("## Required checks must appear exactly once"));
});
