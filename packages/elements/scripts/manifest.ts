// The custom-elements manifest generator (005 FR-007, research.md R-06; reviews/phase-2/spike.md § 2): the analyzer
// (@custom-elements-manifest/analyzer 0.11.0, a root devDependency) runs in process through its `create` API with its
// Lit plugin over packages/elements/src/ocelle-*.ts and the named internal bases, the form controls' src/form-control.ts
// (specs/010-feedback-forms FR-034, O3-01) and, where present, the overlays' src/overlay.ts (008 research.md R-01), as
// its CLI does with custom-elements-manifest.config.mjs, and the output is normalised: the internal bases' modules are
// removed, so the manifest publishes the element modules only, while the members an element inherits from a base stay
// listed on it with `inheritedFrom` and its superclass names the base, as the analyzer writes them (no fold); a base in
// any other file of src/ is not read; every element declaration states its slots, events, CSS parts and CSS custom
// properties, empty when it has none (FR-007); `IconName` in a type is expanded to the union of the icon names, read
// from the `IconName` type of src/icons.ts (US1-11); modules are ordered by path, by code point; members and attributes
// that are not public are dropped, and so are the observed `aria-label`, `role`, `hidden`, `form`, `aria-invalid`,
// `aria-required`, `aria-disabled` and `aria-description` attributes, standard attributes and not members (FR-034;
// specs/010-feedback-forms FR-034), unless the element declares one with a description (012 research.md R-15: the
// controls' moved attributes); every module path and module reference is the shipped file, `dist/<p>.js` for the source
// `src/<p>.ts` (specs/045-manifest-dist-paths FR-001, FR-002), and each element declaration has one
// `custom-element-definition` export (FR-004); a reference that names no existing `.ts` under src/ rejects the generator
// (FR-003); every object's keys are sorted, so the file is stable. `node scripts/manifest.ts`
// (the package's `manifest` script) writes custom-elements.json; the manifest gate (gates/bin/manifest.ts) generates the
// same into memory and compares.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as posix from "node:path/posix";
import { fileURLToPath } from "node:url";
import * as analyzer from "@custom-elements-manifest/analyzer";
import type { Plugin } from "@custom-elements-manifest/analyzer";
import type TypeScript from "typescript";

/**
 * The parts of the analyzer this script uses. Its index.d.ts declares the plugin types but not its `create` and `ts`
 * exports, and its Lit plugin module has no types; `ts` is the analyzer's own TypeScript (5.4.5), typed by the
 * repository's, whose `createSourceFile`, `ScriptTarget` and node guards it shares.
 */
interface Analyzer {
  readonly create: (options: { readonly modules: readonly TypeScript.SourceFile[]; readonly plugins: readonly Plugin[] }) => Manifest;
  readonly ts: typeof TypeScript;
}
const { create, ts } = analyzer as unknown as Analyzer;
const litPluginModule = "@custom-elements-manifest/analyzer/src/features/framework-plugins/lit/lit.js";
const { litPlugin } = (await import(litPluginModule)) as { readonly litPlugin: () => Plugin[] };

/** A custom-elements manifest (schema 1.0.0), as JSON. */
export type Manifest = Record<string, unknown>;

type Json = Record<string, unknown>;

const sourceDir = "packages/elements/src";
const element = /^ocelle-[\w-]+\.ts$/;
/**
 * The internal bases (008 research.md R-01, operator decision "analyse, then drop it", 2026-11-14; specs/010-feedback-forms
 * operator round 3, "Main's rule + FormControl", 2026-11-17): read with the element modules, so the members an element
 * inherits from one are listed on the element with `inheritedFrom`, then removed from the published manifest, which
 * holds no internal module.
 */
const internalBases = ["form-control.ts", "overlay.ts"];
/** Attributes every element may observe that are standard attributes, not its members (FR-034). */
const standardAttributes = new Set(["aria-label", "role", "hidden", "form", "aria-invalid", "aria-required", "aria-disabled", "aria-description"]);
const memberLists = ["slots", "events", "cssParts", "cssProperties"] as const;
const iconsFile = "icons.ts";
const manifestFile = "packages/elements/custom-elements.json";

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function list(value: unknown): Json[] {
  return Array.isArray(value) ? value.filter(isObject) : [];
}

/** The same JSON with every object's keys sorted. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])]));
}

/** A member or attribute with `IconName` in its type text expanded to the union of `names`. */
function expanded(entry: Json, union: string | undefined): Json {
  const type = entry.type;
  if (union === undefined || !isObject(type) || typeof type.text !== "string") return entry;
  return { ...entry, type: { ...type, text: type.text.replace(/\bIconName\b/g, union) } };
}

/** A member the analyzer does not mark private or protected (it marks `#` fields private). */
function isPublic(member: Json): boolean {
  return member.privacy !== "private" && member.privacy !== "protected";
}

/**
 * An attribute the element declares itself, with a description (a JSDoc `@attr`): kept even when it is a standard
 * attribute, as the controls' moved ARIA attributes are (012 research.md R-15).
 */
function declared(attribute: Json): boolean {
  return typeof attribute.description === "string" && attribute.description !== "";
}

function normaliseDeclaration(declaration: Json, union: string | undefined): Json {
  if (declaration.customElement !== true) return declaration;
  const members = list(declaration.members).filter(isPublic);
  const fields = new Set(members.map((member) => member.name));
  const attributes = list(declaration.attributes).filter(
    (attribute) => (declared(attribute) || !standardAttributes.has(String(attribute.name))) && (attribute.fieldName === undefined || fields.has(attribute.fieldName)),
  );
  const out: Json = { ...declaration, members: members.map((member) => expanded(member, union)), attributes: attributes.map((attribute) => expanded(attribute, union)) };
  for (const key of memberLists) out[key] = list(declaration[key]);
  return out;
}

/** Orders two strings by UTF-16 code unit, whatever the process's locale (phase 2 review R1-06). */
function byCodePoint(a: string, b: string): number {
  // Module paths are distinct (one module per file); two equal ones keep their order (test/node/manifest.test.ts).
  return a < b ? -1 : 1;
}

/**
 * The shipped path (`dist/<p>.js`) of the source module a reference names (specs/045-manifest-dist-paths FR-002, FR-003;
 * contracts/manifest-paths.md; research.md R-02). `from` is the referring module's source path (`src/…`). The reference is
 * normalised first, so `..` is resolved here and nowhere later: `./` and `../` against the directory of `from`, a leading
 * `/` and any other path against the package root (the analyzer writes `src/p.ts`, `/src/p.ts` and `./p.ts`, and the stripped
 * `p.ts` of `export * from "../p.ts"`); a normalised `src/<p>.js` is read as `src/<p>.ts`. Then, each with its own message
 * and `exists` asked only after the first two: not under `src/`, not a `.ts` source, and a source that does not exist throw.
 */
export function shippedPath(reference: string, from: string, exists: (source: string) => boolean): string {
  const resolved = /^\.{1,2}\//.test(reference) ? posix.join(posix.dirname(from), reference) : posix.normalize(reference.replace(/^\/+/, ""));
  const source = resolved.startsWith("src/") && resolved.endsWith(".js") ? `${resolved.slice(0, -3)}.ts` : resolved;
  if (!source.startsWith("src/")) throw new Error(`${from}: reference "${reference}" resolves outside src/`);
  if (!source.endsWith(".ts")) throw new Error(`${from}: reference "${reference}" is not a .ts source`);
  if (!exists(source)) throw new Error(`${from}: reference "${reference}" names ${source}, which does not exist`);
  return `dist/${source.slice("src/".length, -".ts".length)}.js`;
}

/** The source path (`src/<p>.ts`) of a shipped path (`dist/<p>.js`), the inverse of `shippedPath`; throws for any other input. */
export function sourcePath(shipped: string): string {
  const match = /^dist\/(.+)\.js$/.exec(shipped);
  if (match?.[1] === undefined) throw new Error(`${shipped} is not a shipped dist/<p>.js path`);
  return `src/${match[1]}.ts`;
}

/** A named re-export's module that is a specifier of another package: not `./`, `../`, `/` or `src/` (research.md R-02, step 0). */
const sourceReference = /^(?:\.{1,2}\/|\/|src\/)/;

/**
 * Moves the package specifier of every named re-export (an export whose own `name` is not `*`, not the declaration's, which
 * is the alias of `export * as ns from`) from `declaration.module` to `declaration.package`, unchanged: the analyzer strips
 * only the single quotes of a specifier, so a double-quoted one arrives as a module (research.md R-02a).
 */
function withPackages(exports: unknown): unknown {
  if (!Array.isArray(exports)) return exports;
  return exports.map((entry: unknown) => {
    if (!isObject(entry) || typeof entry.name !== "string" || entry.name === "*" || !isObject(entry.declaration)) return entry;
    const { module, ...rest } = entry.declaration;
    if (typeof module !== "string" || typeof rest.package === "string" || sourceReference.test(module)) return entry;
    return { ...entry, declaration: { ...rest, package: module } };
  });
}

/** The same JSON with the `module` of every object that has a string `module` and no `package` made its shipped path (research.md R-01). */
function shipped(value: unknown, from: string, exists: (source: string) => boolean): unknown {
  if (Array.isArray(value)) return value.map((each: unknown) => shipped(each, from, exists));
  if (!isObject(value)) return value;
  const out = Object.fromEntries(Object.entries(value).map(([key, each]) => [key, shipped(each, from, exists)]));
  if (typeof value.module === "string" && typeof value.package !== "string") out.module = shippedPath(value.module, from, exists);
  return out;
}

/**
 * A module with its path and references made shipped paths and one definition export per element declaration with a tag
 * name, after its other exports and in declaration order; a definition export the analyzer already wrote for the tag is
 * the one kept (FR-004, FR-006).
 */
function shippedModule(module: Json, exists: (source: string) => boolean): Json {
  const from = module.path;
  if (typeof from !== "string") return module;
  const walked = shipped("exports" in module ? { ...module, exports: withPackages(module.exports) } : module, from, exists) as Json;
  // The module is the one the analyzer read from src/, so its own path names a source that exists; a reference to it is asked about.
  const path = shippedPath(from, from, () => true);
  const exported = (Array.isArray(walked.exports) ? walked.exports : []) as unknown[];
  const isDefinition = (entry: unknown): entry is Json => isObject(entry) && entry.kind === "custom-element-definition";
  const kept = exported.filter(isDefinition);
  const tagged = list(walked.declarations).filter((each) => each.customElement === true && typeof each.tagName === "string");
  const definitions = tagged.map((each) => kept.find((entry) => entry.name === each.tagName) ?? { kind: "custom-element-definition", name: each.tagName, declaration: { name: each.name, module: shippedPath(from, from, exists) } });
  if (!("exports" in walked) && definitions.length === 0) return { ...walked, path };
  return { ...walked, path, exports: [...exported.filter((entry) => !isDefinition(entry)), ...definitions, ...kept.filter((entry) => !definitions.includes(entry))] };
}

/**
 * The normalised manifest: the shapes above, with every module path and module reference its shipped `dist/<p>.js` (FR-001,
 * FR-002; `exists` says whether a `src/…` source is there, once per source) and the definition exports (FR-004).
 */
export function normalise(raw: Manifest, names: readonly string[], exists: (source: string) => boolean): Manifest {
  const union = names.length === 0 ? undefined : names.map((name) => JSON.stringify(name)).join(" | ");
  const known = new Map<string, boolean>();
  const present = (source: string): boolean => known.get(source) ?? (known.set(source, exists(source)), known.get(source) === true);
  const modules = list(raw.modules)
    .map((module): Json => shippedModule({ ...module, declarations: list(module.declarations).map((declaration) => normaliseDeclaration(declaration, union)) }, present))
    .sort((a, b) => byCodePoint(String(a.path), String(b.path)));
  return sorted({ ...raw, modules }) as Manifest;
}

/**
 * The string literals of the `IconName` type alias in the text of src/icons.ts, in order (a union of them, or one);
 * none without the alias.
 */
export function iconNames(text: string): string[] {
  const file = ts.createSourceFile(iconsFile, text, ts.ScriptTarget.ES2015);
  for (const statement of file.statements) {
    if (!ts.isTypeAliasDeclaration(statement) || statement.name.text !== "IconName") continue;
    const members = ts.isUnionTypeNode(statement.type) ? statement.type.types : [statement.type];
    return members.flatMap((member) => (ts.isLiteralTypeNode(member) && ts.isStringLiteral(member.literal) ? [member.literal.text] : []));
  }
  return [];
}

function build(root: string): Manifest {
  const dir = join(root, sourceDir);
  // Stryker disable next-line ArrayDeclaration: equivalent, a missing directory then lists one name, "Stryker was here", which is neither an ocelle-*.ts module nor an internal base, so nothing is read and the generator rejects as with none (T025)
  const names = existsSync(dir) ? readdirSync(dir) : [];
  const files = names.filter((name) => element.test(name));
  if (files.length === 0) throw new Error(`no element module ${sourceDir}/ocelle-*.ts under ${root}`);
  const read = [...files, ...names.filter((name) => internalBases.includes(name))];
  const modules = read.map((name) => ts.createSourceFile(`src/${name}`, readFileSync(join(dir, name), "utf8"), ts.ScriptTarget.ES2015, true));
  const analysed = create({ modules, plugins: litPlugin() });
  const raw = { ...analysed, modules: list(analysed.modules).filter((module) => !internalBases.some((name) => module.path === `src/${name}`)) };
  const icons = join(dir, iconsFile);
  return normalise(raw, existsSync(icons) ? iconNames(readFileSync(icons, "utf8")) : [], (source) => existsSync(join(root, "packages/elements", source)));
}

/** The generated manifest of the element source under `root`; a rejection, not a synchronous throw, for any error (a mapping error included). */
export function generate(root: string): Promise<Manifest> {
  return new Promise((resolve) => {
    resolve(build(root));
  });
}

export function serialise(manifest: Manifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/** Writes packages/elements/custom-elements.json under `root` (the repository root) from its element source. */
export async function writeManifest(root: string): Promise<void> {
  writeFileSync(join(root, manifestFile), serialise(await generate(root)));
}

// Stryker disable next-line all: process boundary, the package's manifest script; writeManifest is tested in test/node/manifest.test.ts and the manifest gate compares the file it writes with a regeneration
if (import.meta.main) await writeManifest(fileURLToPath(new URL("../../..", import.meta.url)));
