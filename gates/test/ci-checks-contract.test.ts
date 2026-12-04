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
