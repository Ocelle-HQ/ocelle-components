// The custom-elements manifest generator (005 FR-007, research.md R-06; reviews/phase-2/spike.md § 2): the analyzer
// (@custom-elements-manifest/analyzer 0.11.0, a root devDependency) runs in process through its `create` API with its
// Lit plugin over packages/elements/src/ocelle-*.ts and their reachable internal superclass modules (op 063), as
// its CLI does with custom-elements-manifest.config.mjs, and the output is normalised: the internal bases' modules are
// removed, so the manifest publishes the element modules only, while the members an element inherits from a base stay
// listed on it with `inheritedFrom` and its superclass names the base, as the analyzer writes them (no fold).
// Every element declaration states its slots, events, CSS parts and CSS custom
// properties, empty when it has none (FR-007); `IconName` in a type is expanded to the union of the icon names, read
// from the `IconName` type of src/icons.ts (US1-11); modules are ordered by path, by code point; members and attributes
// that are not public are dropped, and so are the observed `aria-label`, `role`, `hidden`, `form`, `aria-invalid`,
// `aria-required`, `aria-disabled` and `aria-description` attributes, standard attributes and not members (FR-034;
// specs/010-feedback-forms FR-034), unless the element declares one with a description (012 research.md R-15: the
// controls' moved attributes); every object's keys are sorted, so the file is stable. `node scripts/manifest.ts`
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

export function normalise(raw: Manifest, names: readonly string[]): Manifest {
  const union = names.length === 0 ? undefined : names.map((name) => JSON.stringify(name)).join(" | ");
  const modules = list(raw.modules)
    .map((module): Json => ({ ...module, declarations: list(module.declarations).map((declaration) => normaliseDeclaration(declaration, union)) }))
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

interface SourceModule {
  readonly file: TypeScript.SourceFile;
  readonly classes: ReadonlyMap<string, TypeScript.ClassDeclaration>;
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

/** The exact source inputs shared by the package writer, gate and raw CLI. */
export function manifestSources(pkg: string): TypeScript.SourceFile[] {
  const src = join(pkg, "src");
  if (!existsSync(src)) return [];
  const dir = realpathSync(src);
  const inputs = new Map<string, SourceModule>();
  const classNames = new Map<string, string>();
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
      const previous = classNames.get(name);
      if (previous !== undefined) throw new Error(`ambiguous superclass declaration ${name} in ${previous} and ${key}`);
      classNames.set(name, key);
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
      } else if (input.classes.has(parent)) {
        visit(input, parent);
      } else {
        external.add(parent);
      }
    }
    active.delete(declaration);
    complete.add(declaration);
  }

  const elements = readdirSync(dir).filter((name) => element.test(name)).sort().map((name) => load(`src/${name}`, name));
  for (const input of elements) {
    for (const name of input.classes.keys()) visit(input, name);
  }
  for (const name of external) {
    if (classNames.has(name)) throw new Error(`external superclass ${name} conflicts with a selected class`);
  }
  return [...inputs.values()].map(({ file }) => file);
}

export function generate(root: string): Promise<Manifest> {
  return Promise.resolve().then(() => {
    const pkg = join(root, packageDir);
    const sources = manifestSources(pkg);
    if (sources.length === 0) throw new Error(`no element module ${packageDir}/src/ocelle-*.ts under ${root}`);
    const analysed = create({ modules: sources, plugins: litPlugin() });
    const modules = list(analysed.modules).filter(({ path }) =>
      typeof path === "string" && posix.dirname(path) === "src" && element.test(posix.basename(path)));
    const icons = join(pkg, "src", iconsFile);
    return normalise({ ...analysed, modules }, existsSync(icons) ? iconNames(readFileSync(icons, "utf8")) : []);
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
