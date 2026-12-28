// The custom-elements manifest generator (005 FR-007, research.md R-06; reviews/phase-2/spike.md § 2): the analyzer
// (@custom-elements-manifest/analyzer 0.11.0, a root devDependency) runs in process through its `create` API with its
// Lit plugin over packages/elements/src/ocelle-*.ts — at the package root or, since the 065 co-location probe, under
// src/components/<layer>/<tag>/ (RISK-002) — and their reachable internal superclass modules (op 063), as
// its CLI does with custom-elements-manifest.config.mjs, and the output is normalised: the internal bases' modules are
// removed, so the manifest publishes the element modules only, while the members an element inherits from a base stay
// listed on it with `inheritedFrom` and its superclass names the base. When internal ancestors redeclare a field,
// attribute or event, its metadata and origin come from the nearest declaration.
// Every element declaration states its slots, events, CSS parts and CSS custom
// properties, empty when it has none (FR-007); `IconName` in a type is expanded to the union of the icon names, read
// from the `IconName` type of src/shared/icons.ts (US1-11); modules are ordered by path, by code point; members and attributes
// that are not public are dropped, and so are the observed `aria-label`, `role`, `hidden`, `form`, `aria-invalid`,
// `aria-required`, `aria-disabled` and `aria-description` attributes, standard attributes and not members (FR-034;
// specs/010-feedback-forms FR-034), unless the element declares one with a description (012 research.md R-15: the
// controls' moved attributes); every module path and module reference is the shipped file, `dist/<p>.js` for the source
// `src/<p>.ts` (specs/045-manifest-dist-paths FR-001, FR-002), and an element module the flat `dist/<tag>.js` whatever
// its source layout (065 probe RISK-001), and each element declaration has one
// `custom-element-definition` export (FR-004); a reference that names no existing `.ts` under src/ rejects the generator
// (FR-003); every object's keys are sorted, so the file is stable. `node scripts/manifest.ts`
// (the package's `manifest` script) writes custom-elements.json; the manifest gate (gates/bin/manifest.ts) generates the
// same into memory and compares.
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { isAbsolute, join, posix, relative, sep } from "node:path";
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

const packageDir = "packages/elements";
const element = /^ocelle-[\w-]+\.ts$/;
/** Attributes every element may observe that are standard attributes, not its members (FR-034). */
const standardAttributes = new Set(["aria-label", "role", "hidden", "form", "aria-invalid", "aria-required", "aria-disabled", "aria-description"]);
const memberLists = ["slots", "events", "cssParts", "cssProperties"] as const;
const iconsFile = "shared/icons.ts";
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
 * Whether `source` (`src/…`) is an element module: `src/<tag>.ts` at the package root (005's layout) or, since the 065
 * co-location probe (RISK-002), `src/components/<layer>/<tag>/<tag>.ts` beside the rest of the element. An element
 * module ships at the flat `dist/<tag>.js` whatever its source layout — RISK-001's relayout moves the nested emission
 * up — so both layouts map to the same shipped path (specs/045-manifest-dist-paths FR-001). The guard clauses keep
 * every mechanical replacement type-valid and decided (R-17): one chain comparing `parts.length` to two literals
 * narrows to an impossible comparison under a LogicalOperator mutant (TS2367).
 */
// Stryker disable next-line BlockStatement: the {} replacement drops the required return (TS2366); every other replacement stays type-valid and test/node/manifest.test.ts kills it
function isElementSource(source: string): boolean {
  if (!element.test(posix.basename(source))) return false;
  const parts = source.slice("src/".length).split("/");
  if (parts.length === 1) return true;
  if (parts.length !== 4) return false;
  return parts[0] === "components" && parts[2] === posix.basename(source, ".ts");
}

/**
 * Whether `source` ships at the flat `dist/<basename>.js` without being an element module: a `src/shared/` module,
 * or a component-owned module — an owned helper or the component's styles module — inside a
 * `src/components/<layer>/<tag>/` directory (065 R-1, R-9: the relayout flattens both, and the manifest names them
 * flat). The guard clauses keep every mechanical replacement type-valid and decided (R-17), and the `typeof` clause
 * gives the tag a definite `string` for the pattern test.
 */
// Stryker disable next-line BlockStatement: the {} replacement drops the required return (TS2366); every other replacement stays type-valid and test/node/manifest.test.ts kills it
function shipsFlat(source: string): boolean {
  const parts = source.slice("src/".length).split("/");
  if (parts[0] === "shared") return parts.length === 2;
  if (parts.length !== 4 || parts[0] !== "components") return false;
  const tag = parts[2];
  return typeof tag === "string" && /^ocelle-[\w-]+$/.test(tag);
}

/**
 * The shipped path (`dist/<p>.js`) of the source module a reference names (specs/045-manifest-dist-paths FR-002, FR-003;
 * contracts/manifest-paths.md; research.md R-02). `from` is the referring module's source path (`src/…`). The reference is
 * normalised first, so `..` is resolved here and nowhere later: `./` and `../` against the directory of `from`, a leading
 * `/` and any other path against the package root (the analyzer writes `src/p.ts`, `/src/p.ts` and `./p.ts`, and the stripped
 * `p.ts` of `export * from "../p.ts"`); a normalised `src/<p>.js` is read as `src/<p>.ts`. Then, each with its own message
 * and `exists` asked only after the first two: not under `src/`, not a `.ts` source, and a source that does not exist throw.
 * An element module, in either layout, ships at the flat `dist/<tag>.js`; a src/shared/ module and a component-owned
 * helper or styles module also ship flat, at `dist/<name>.js`, whatever their source directory (065 R-1, R-9).
 */
export function shippedPath(reference: string, from: string, exists: (source: string) => boolean): string {
  const resolved = /^\.{1,2}\//.test(reference) ? posix.join(posix.dirname(from), reference) : posix.normalize(reference.replace(/^\/+/, ""));
  const source = resolved.startsWith("src/") && resolved.endsWith(".js") ? `${resolved.slice(0, -3)}.ts` : resolved;
  if (!source.startsWith("src/")) throw new Error(`${from}: reference "${reference}" resolves outside src/`);
  if (!source.endsWith(".ts")) throw new Error(`${from}: reference "${reference}" is not a .ts source`);
  if (!exists(source)) throw new Error(`${from}: reference "${reference}" names ${source}, which does not exist`);
  if (isElementSource(source)) return `dist/${posix.basename(source, ".ts")}.js`;
  if (shipsFlat(source)) return `dist/${posix.basename(source, ".ts")}.js`;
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
 * The string literals of the `IconName` type alias in the text of src/shared/icons.ts, in order (a union of them, or one);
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

interface SourceModule {
  readonly file: TypeScript.SourceFile;
  readonly classes: ReadonlyMap<string, TypeScript.ClassDeclaration>;
}

interface SourceClass {
  readonly path: string;
  readonly parent?: string;
}

function superclass(declaration: TypeScript.ClassDeclaration): string | undefined {
  const expression = declaration.heritageClauses?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]?.expression;
  return expression !== undefined && ts.isIdentifier(expression) ? expression.text : undefined;
}

/** The analyzer links unaliased class names. Relative named imports are the local superclass edges used by the elements. */
function superclassImport(file: TypeScript.SourceFile, name: string): string | undefined {
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const path = statement.moduleSpecifier.text;
    if (!path.startsWith("./") && !path.startsWith("../")) continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
    const imported = bindings.elements.find((binding) => binding.name.text === name);
    if (imported === undefined) continue;
    if (imported.propertyName !== undefined && imported.propertyName.text !== name) {
      throw new Error(`the manifest analyzer cannot link aliased superclass ${name} in ${file.fileName}`);
    }
    return path;
  }
  return undefined;
}

/**
 * The source keys of every element module under src/, in code-point order: the legacy root scan (`src/<tag>.ts`, 005)
 * and the nested co-located layout (`src/components/<layer>/<tag>/<tag>.ts`, 065 probe RISK-002) — the probe tree
 * holds both layouts, so both are discovered.
 */
// Stryker disable next-line BlockStatement: the {} replacement drops the required return (TS2366); generate is covered by test/node/manifest.test.ts
function elementSourceKeys(dir: string): string[] {
  const keys = readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && element.test(entry.name)).map((entry) => `src/${entry.name}`);
  const components = join(dir, "components");
  if (existsSync(components)) {
    for (const layer of readdirSync(components, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
      // Stryker disable next-line LogicalOperator: equivalent, every directory under src/components/<layer> is an element directory (the probe's slice), so the || passes the same tags
      for (const tag of readdirSync(join(components, layer.name), { withFileTypes: true }).filter((entry) => entry.isDirectory() && element.test(`${entry.name}.ts`))) {
        keys.push(`src/components/${layer.name}/${tag.name}/${tag.name}.ts`);
      }
    }
  }
  // Stryker disable next-line MethodExpression: equivalent, the analyzer publishes the modules in its own order — the whole suite passes with unsorted keys, so the sort is determinism-only (R-17's mutation shard)
  return keys.sort();
}

function selectSources(pkg: string, selectedClasses: Map<string, SourceClass>): TypeScript.SourceFile[] {
  const src = join(pkg, "src");
  if (!existsSync(src)) return [];
  const dir = realpathSync(src);
  const inputs = new Map<string, SourceModule>();
  const external = new Set<string>();
  const active = new Set<TypeScript.ClassDeclaration>();
  const complete = new Set<TypeScript.ClassDeclaration>();

  function load(path: string, specifier: string): SourceModule {
    if (!path.startsWith("src/")) throw new Error(`superclass source escapes src/: ${specifier}`);
    const absolute = realpathSync(join(dir, path.slice("src/".length)));
    const local = relative(dir, absolute);
    if (isAbsolute(local) || local === ".." || local.startsWith(`..${sep}`)) {
      throw new Error(`superclass source escapes src/: ${specifier}`);
    }
    const key = `src/${local.split(sep).join("/")}`;
    const cached = inputs.get(key);
    if (cached !== undefined) return cached;
    const file = ts.createSourceFile(key, readFileSync(absolute, "utf8"), ts.ScriptTarget.ES2015, true);
    const classes = new Map<string, TypeScript.ClassDeclaration>();
    for (const statement of file.statements) {
      if (!ts.isClassDeclaration(statement) || statement.name === undefined) continue;
      const name = statement.name.text;
      const previous = selectedClasses.get(name);
      if (previous !== undefined) throw new Error(`ambiguous superclass declaration ${name} in ${previous.path} and ${key}`);
      selectedClasses.set(name, { path: key });
      classes.set(name, statement);
    }
    const input = { file, classes };
    inputs.set(key, input);
    return input;
  }

  function visit(input: SourceModule, name: string): void {
    const declaration = input.classes.get(name);
    const path = input.file.fileName;
    if (declaration === undefined) throw new Error(`superclass ${name} is not declared in ${path}`);
    if (complete.has(declaration)) return;
    if (active.has(declaration)) throw new Error(`superclass cycle at ${path}: ${name}`);
    active.add(declaration);
    const parent = superclass(declaration);
    if (parent !== undefined) {
      const specifier = superclassImport(input.file, parent);
      if (specifier !== undefined) {
        const target = posix.join(posix.dirname(path), specifier);
        visit(load(target, posix.normalize(specifier)), parent);
        selectedClasses.set(name, { path, parent });
      } else if (input.classes.has(parent)) {
        visit(input, parent);
        selectedClasses.set(name, { path, parent });
      } else {
        external.add(parent);
      }
    }
    active.delete(declaration);
    complete.add(declaration);
  }

  const elements = elementSourceKeys(dir).map((key) => load(key, key));
  for (const input of elements) {
    for (const name of input.classes.keys()) visit(input, name);
  }
  for (const name of external) {
    if (selectedClasses.has(name)) throw new Error(`external superclass ${name} conflicts with a selected class`);
  }
  return [...inputs.values()].map(({ file }) => file);
}

/** The exact source inputs and their provenance plugin shared by the writer, gate and raw CLI. */
export function manifestSources(pkg: string): { readonly sources: TypeScript.SourceFile[]; readonly provenance: Plugin } {
  const classes = new Map<string, SourceClass>();
  const sources = selectSources(pkg, classes);
  return { sources, provenance: inheritedOriginPlugin(classes) };
}

function isElementModule(path: unknown): boolean {
  return typeof path === "string" && isElementSource(path);
}

const originLists = ["members", "attributes", "events"] as const;
type OriginList = typeof originLists[number];

interface ClassRows {
  readonly name: string;
  readonly path: string;
  readonly own: Record<OriginList, ReadonlyMap<string, Json>>;
}

function nearestOrigin(row: Json, key: OriginList, chain: readonly ClassRows[]): Json {
  const { name, inheritedFrom } = row;
  if ((key === "members" && row.kind !== "field") || typeof name !== "string" || !isObject(inheritedFrom)) return row;
  const reported = chain.findIndex((owner) =>
    owner.name === inheritedFrom.name && owner.path === inheritedFrom.module && owner.own[key].has(name));
  if (reported <= 0 || isElementModule(chain[reported]?.path)) return row;
  const nearest = chain.slice(1, reported).find((owner) => owner.own[key].has(name));
  if (nearest === undefined || isElementModule(nearest.path)) return row;
  const direct = chain[0]?.own[key].get(name);
  if (direct === undefined) {
    return { ...nearest.own[key].get(name), inheritedFrom: { name: nearest.name, module: nearest.path } };
  }
  // The same repeated internal declarations also overwrite the published class's directly owned row.
  const own = { ...direct };
  delete own.inheritedFrom;
  return own;
}

function originRows(value: unknown, fieldsOnly = false): ReadonlyMap<string, Json> {
  const rows = new Map<string, Json>();
  for (const row of list(value)) {
    if (typeof row.name === "string" && (!fieldsOnly || row.kind === "field")) rows.set(row.name, row);
  }
  return rows;
}

function inheritedOriginPlugin(classes: ReadonlyMap<string, SourceClass>): Plugin {
  const rowsByClass = new Map<string, ClassRows>();
  return {
    name: "ocelle: nearest inherited origin",
    initialize() {
      rowsByClass.clear();
    },
    moduleLinkPhase({ moduleDoc }: { readonly moduleDoc: { readonly path: string; readonly declarations?: unknown } }) {
      for (const declaration of list(moduleDoc.declarations)) {
        if (declaration.kind !== "class" || typeof declaration.name !== "string") continue;
        if (classes.get(declaration.name)?.path !== moduleDoc.path) continue;
        // Capture own rows before linking replaces them. The original fields still receive initializer resolution.
        const own = {
          members: originRows(declaration.members, true),
          attributes: originRows(declaration.attributes),
          events: originRows(declaration.events),
        };
        rowsByClass.set(declaration.name, { name: declaration.name, path: moduleDoc.path, own });
      }
    },
    packageLinkPhase({ customElementsManifest }: { readonly customElementsManifest: { readonly modules: unknown } }) {
      for (const module of list(customElementsManifest.modules)) {
        if (!isElementModule(module.path)) continue;
        for (const declaration of list(module.declarations)) {
          if (declaration.kind !== "class" || typeof declaration.name !== "string") continue;
          if (rowsByClass.get(declaration.name)?.path !== module.path) continue;
          const chain: ClassRows[] = [];
          for (let name: string | undefined = declaration.name; name !== undefined; name = classes.get(name)?.parent) {
            const own = rowsByClass.get(name);
            if (own !== undefined) chain.push(own);
          }
          // The linker's row may carry metadata and origin from different declarations.
          for (const key of originLists) {
            if (Array.isArray(declaration[key])) declaration[key] = list(declaration[key]).map((row) => nearestOrigin(row, key, chain));
          }
        }
      }
    },
  };
}

export function generate(root: string): Promise<Manifest> {
  return Promise.resolve().then(() => {
    const pkg = join(root, packageDir);
    const { sources, provenance } = manifestSources(pkg);
    if (sources.length === 0) throw new Error(`no element module ${packageDir}/src/ocelle-*.ts under ${root}`);
    const analysed = create({ modules: sources, plugins: [...litPlugin(), provenance] });
    const modules = list(analysed.modules).filter(({ path }) => isElementModule(path));
    const icons = join(pkg, "src", iconsFile);
    return normalise({ ...analysed, modules }, existsSync(icons) ? iconNames(readFileSync(icons, "utf8")) : [], (source) => existsSync(join(pkg, source)));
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
