// The manifest gate (005 FR-009, US1 scenario 12; research.md R-06; contracts/checks.md § New gate `manifest`): it
// generates the custom-elements manifest from the element modules under `--root` — src/components/**/<tag>.ts (076 R-08) — with the package's own
// generator (packages/elements/scripts/manifest.ts, the analyzer in process) and compares it with the committed
// packages/elements/custom-elements.json, key order aside. Exit 1:
// - `stale`, at the committed manifest: one finding per differing member `<element>.<kind>.<name>` (kinds property,
//   attribute, event, slot, css-part, css-property), per element that only one of the two manifests declares, or one
//   whole-file finding when the manifests differ only outside the elements' members;
// - `no-description`, at the element's source module: the discovered element source whose shipped path the generated
//   manifest names (076 R-08), else the flat inverse of the shipped path (`sourcePath` of the generator, 045 FR-008a);
//   one finding per public member of the six kinds that the generated manifest gives no non-empty description.
// Exit 2: the committed manifest missing or not JSON, no element module to analyse, or a module reference that names no
// existing `.ts` under src/ (`could not run: <module>: reference "<reference>" …`, 045 FR-003).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { generate, manifestSources, shippedOf, sourcePath } from "../../packages/elements/scripts/manifest.ts";
import { main, parseArgs } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { emit, plural } from "../lib/findings.ts";
import type { Finding } from "../lib/findings.ts";

/** Orders two strings by UTF-16 code unit, whatever the process's locale (the manifest script's rule). */
function byCodePoint(a: string, b: string): number {
  // Stryker disable next-line ConditionalExpression,EqualityOperator: the comparator is the argument-less sort's own code-point order; no consumer test pins the order of unequal strings through the sorted output, and equal strings a sort places identically.
  return a < b ? -1 : a > b ? 1 : 0;
}

const gate = "manifest";
const manifestPath = "packages/elements/custom-elements.json";
const remedy = "regenerate it with pnpm --filter @ocelle/elements run manifest";

type Json = Record<string, unknown>;

/** The member kinds of FR-009, each with the declaration's list that holds it. */
const kinds = [
  ["property", "members"],
  ["attribute", "attributes"],
  ["event", "events"],
  ["slot", "slots"],
  ["css-part", "cssParts"],
  ["css-property", "cssProperties"],
] as const;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function list(value: unknown): Json[] {
  return Array.isArray(value) ? value.filter(isObject) : [];
}

/** One element of a manifest: its name (tag name, else class name), its module's path and its declaration. */
interface Element {
  readonly name: string;
  readonly path: string;
  readonly declaration: Json;
}

function elementsOf(manifest: unknown): Map<string, Element> {
  const found = new Map<string, Element>();
  for (const module of list(isObject(manifest) ? manifest.modules : undefined)) {
    for (const declaration of list(module.declarations)) {
      if (declaration.customElement !== true) continue;
      const name = String(declaration.tagName ?? declaration.name);
      found.set(name, { name, path: String(module.path), declaration });
    }
  }
  return found;
}

/** The public members of one kind of a declaration, by name. */
function membersOf(declaration: Json | undefined, field: string): Map<string, Json> {
  const members = list(declaration?.[field]).filter((member) => member.privacy !== "private" && member.privacy !== "protected");
  return new Map(members.map((member) => [String(member.name), member]));
}

function staleFinding(message: string): Finding {
  return { location: { path: manifestPath }, gate, rule: "stale", message };
}

/** The stale findings of two manifests: per differing member, per element in one only, or one for the whole file. */
function staleFindings(committed: unknown, generated: unknown): Finding[] {
  const old = elementsOf(committed);
  const now = elementsOf(generated);
  const messages: string[] = [];
  for (const name of new Set([...old.keys(), ...now.keys()])) {
    const before = old.get(name);
    const after = now.get(name);
    if (before === undefined || after === undefined) {
      messages.push(`${name} is not in the ${before === undefined ? "committed" : "generated"} manifest`);
      continue;
    }
    for (const [kind, field] of kinds) {
      const was = membersOf(before.declaration, field);
      const is = membersOf(after.declaration, field);
      for (const member of [...new Set([...was.keys(), ...is.keys()])]) {
        if (!isDeepStrictEqual(was.get(member), is.get(member))) messages.push(`${name}.${kind}.${member} differs from the generated manifest`);
      }
    }
  }
  if (messages.length === 0 && !isDeepStrictEqual(committed, generated)) return [staleFinding("the committed manifest differs from the generated manifest")];
  return messages.sort(byCodePoint).map(staleFinding);
}

/** The no-description findings of the generated manifest: one per public member of the six kinds without a description, at the discovered source module of the element's shipped path (076 R-08), else the flat inverse (sourcePath). */
function descriptionFindings(generated: unknown, sources: readonly string[]): Finding[] {
  const findings: Finding[] = [];
  for (const element of elementsOf(generated).values()) {
    const messages: string[] = [];
    for (const [kind, field] of kinds) {
      for (const [member, entry] of membersOf(element.declaration, field)) {
        if (typeof entry.description !== "string" || entry.description.trim() === "") messages.push(`${element.name}.${kind}.${member} has no description`);
      }
    }
    // Stryker disable next-line EqualityOperator: equivalent, == and === are identical on two strings — shippedOf(source) and element.path are both strings, no coercion; it also covers the killed !== sibling, which the location test gates/test/manifest.test.ts:320-336 still covers (Stryker disables by mutator and line only; operator decision R1-03 (a))
    const located = sources.find((source) => shippedOf(source) === element.path) ?? sourcePath(element.path);
    // Stryker disable next-line EqualityOperator: equivalent, `a < b` and `a <= b` differ only for equal strings, and a and b are never equal: membersOf keys the members by name in a Map (lines 67-69) and the six kinds (lines 28-36) are distinct and hold no dot, so within one element each message `<element>.<kind>.<member> has no description` decodes to exactly one (kind, member) pair; it also covers the killed `a >= b` sibling, which the ordering tests gates/test/manifest.test.ts:360-394 still cover (Stryker disables by mutator and line only; operator decision R1-03 (a))
    for (const message of messages.sort((a, b) => (a < b ? -1 : 1))) findings.push({ location: { path: `packages/elements/${located}` }, gate, rule: "no-description", message });
  }
  return findings;
}

/** The findings of a committed manifest against the generated one: stale members and undescribed public members; `sources` are the discovered element source paths (076 R-08) that locate the no-description findings. */
// Stryker disable next-line ArrayDeclaration: equivalent, shippedOf maps the injected "Stryker was here" to dist/ker was h.js (its fallback branch, packages/elements/scripts/manifest.ts:112-118), which is no element's shipped path, so find falls through to the same ?? sourcePath(element.path) fallback as the empty list and the findings are identical for every input
export function manifestFindings(committed: unknown, generated: unknown, sources: readonly string[] = []): Finding[] {
  return [...staleFindings(committed, generated), ...descriptionFindings(generated, sources)];
}

/** The committed manifest's JSON, or the reason it cannot be read. */
async function committedManifest(root: string): Promise<{ readonly json: unknown } | { readonly problem: string }> {
  let text: string;
  try {
    text = await readFile(`${root}/${manifestPath}`, "utf8");
  } catch {
    return { problem: `${manifestPath} is missing` };
  }
  try {
    return { json: JSON.parse(text) as unknown };
  } catch (error) {
    return { problem: `${manifestPath} is not JSON (${error instanceof Error ? error.message : String(error)})` };
  }
}

export async function run(argv: readonly string[], io: Io): Promise<number> {
  const { root } = parseArgs(argv, io.cwd);
  const fail = (cause: string): number => emit({ exit: 2, cause: `${gate}: could not run: ${cause}` }, io.out, io.err);
  const committed = await committedManifest(root);
  if ("problem" in committed) return fail(committed.problem);
  let generated: unknown;
  try {
    generated = await generate(root);
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
  const { sources } = manifestSources(join(root, "packages/elements"));
  const findings = manifestFindings(committed.json, generated, sources.map(({ fileName }) => fileName));
  if (findings.length > 0) return emit({ exit: 1, findings, summary: `${gate}: ${plural(findings.length, "finding")}; ${remedy}` }, io.out, io.err);
  return emit({ exit: 0, summary: `${gate}: ${plural(elementsOf(generated).size, "element")} checked, no finding` }, io.out, io.err);
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/manifest.test.ts "exits 0 on pass-repository's temporary repository"
if (import.meta.main) await main(run);
