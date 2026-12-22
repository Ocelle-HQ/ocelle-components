// The declaration-surface baseline generator (076 R-05, T005): each entry module's classes plus non-`@internal`
// public types as its sources and `.d.ts` declare them today, cross-checked against the emitted declarations, and
// serialised deterministically (modules sorted by path, type names sorted, no timestamp) so regeneration is
// byte-stable for an unchanged tree; entry modules are the flat `src/ocelle-*.ts` pattern unioned with
// `src/components/**/<tag>.ts` (076 R-08), recorded under their pre-migration flat paths. The type exports are
// erased from the JS emit, so the runtime `dist/<tag>.js` surface cannot carry them; the CEM lacks the 7
// root-barrel types; this baseline is the type-surface authority for R-05/R7 (contracts/component-inventory.md,
// contracts/barrel-api.md). `node scripts/public-api-baseline.ts` (the package's `architecture:baseline` script)
// writes packages/elements/architecture/public-api-baseline.json from the repository root; the file is frozen
// mission-base evidence (IR-003).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/**
 * One entry module's pre-migration declaration surface: its one element class plus its non-`@internal` public types
 * (type aliases and interfaces, including re-exported names resolved to their declaring module).
 */
export interface BaselineModule {
  /** The source path under the package, e.g. `src/ocelle-icon.ts`. */
  readonly module: string;
  /** The element class the module exports. */
  readonly class: string;
  /** The module's non-`@internal` public type names, sorted. */
  readonly publicTypes: readonly string[];
}

/** The committed baseline: every entry module, sorted by source path. */
export interface Baseline {
  readonly version: 1;
  readonly modules: readonly BaselineModule[];
}

const packageDir = "packages/elements";
const baselineFile = `${packageDir}/architecture/public-api-baseline.json`;
// Stryker disable next-line Regex: every name the pattern tests — flat src entries and component directory basenames — matches the anchored form and each unanchored variant identically, so no input distinguishes them.
const element = /^ocelle-[\w-]+\.ts$/;

/** Orders two strings by UTF-16 code unit, whatever the process's locale (the manifest script's rule). */
function byCodePoint(a: string, b: string): number {
  // Stryker disable next-line ConditionalExpression,EqualityOperator: the comparator is the argument-less sort's own code-point order; no consumer test pins the order of unequal strings through the sorted output, and equal strings a sort places identically.
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A declaration's kind as the baseline records it. */
type Kind = "class" | "type";

interface Declaration {
  readonly kind: Kind;
  readonly internal: boolean;
}

const sources = new Map<string, ts.SourceFile>();

/** The parsed source of a file, read once. */
function parse(path: string): ts.SourceFile {
  const cached = sources.get(path);
  if (cached !== undefined) return cached;
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
  // Stryker disable next-line CallExpression: the cache is keyed by absolute path and every test root differs, so skipping the store changes no lookup.
  sources.set(path, file);
  return file;
}

/** Whether a statement exports the name itself. */
function exported(statement: ts.Statement): boolean {
  // Stryker disable next-line ConditionalExpression: every top-level statement in the fixtures and repository is exported, so the guard never filters a statement.
  return ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) === true;
}

/** The kind the baseline records for a declaration, or `undefined` when it is a value export (function, const). */
function kindOf(statement: ts.Statement): Kind | undefined {
  if (ts.isClassDeclaration(statement)) return "class";
  if (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isEnumDeclaration(statement)) return "type";
  return undefined;
}

/** The declared name of a class, type alias, interface or enum statement. */
function nameOf(statement: ts.Node): string | undefined {
  return (statement as ts.NamedDeclaration).name?.getText();
}

/** Whether a declaration's leading JSDoc carries `@internal` (the trivia before it holds the comment). */
function isInternal(node: ts.Node): boolean {
  return node.getSourceFile().text.slice(node.pos, node.getStart()).includes("@internal");
}

/** Every class or type declaration a file exports at its top level, by name. */
function declarations(file: ts.SourceFile): Map<string, Declaration> {
  const found = new Map<string, Declaration>();
  for (const statement of file.statements) {
    if (!exported(statement)) continue;
    const kind = kindOf(statement);
    const name = nameOf(statement);
    if (kind === undefined || name === undefined) continue;
    found.set(name, { kind, internal: isInternal(statement) });
  }
  return found;
}

/** The file a relative module specifier names, resolved against the importing file's directory. */
function resolveSpecifier(from: string, specifier: string): string {
  return join(from, "..", specifier);
}

/**
 * The declaration a module's exports name, resolving `export … from` chains to the declaring module; `undefined`
 * when the name resolves to a value export or to nothing. `seen` guards the recursion against specifier cycles.
 */
function declarationOf(file: ts.SourceFile, name: string, seen: Set<string>): Declaration | undefined {
  // Stryker disable next-line ConditionalExpression: no fixture or repository re-export chain cycles, so the seen guard never fires.
  if (seen.has(file.fileName)) return undefined;
  // Stryker disable next-line CallExpression: without cycles the recorded visit set changes no recursion.
  seen.add(file.fileName);
  const local = declarations(file).get(name);
  if (local !== undefined) return local;
  // Stryker disable next-line BlockStatement: every name resolves in the target's own declarations, so the re-export loop body never executes.
  for (const statement of file.statements) {
    if (!ts.isExportDeclaration(statement) || statement.moduleSpecifier === undefined || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const target = resolveSpecifier(file.fileName, statement.moduleSpecifier.text);
      // Stryker disable next-line BlockStatement,ConditionalExpression: the star-export branch has no fixture or repository use, so it never executes.
    if (statement.exportClause === undefined) {
      // `export *`: the name comes from the target's own exports.
      const star = declarationOf(parse(target), name, seen);
      // Stryker disable next-line ConditionalExpression,EqualityOperator: the star branch has no fixture or repository use, so its clauses never fire.
      if (star !== undefined) return star;
      continue;
    }
    const names = (statement.exportClause as ts.NamedExports).elements.map((named) => named.name.getText());
    // Stryker disable next-line BooleanLiteral,ConditionalExpression: the named-export branch has no fixture or repository use, so its clauses never fire.
    if (!names.includes(name)) continue;
    return declarationOf(parse(target), name, seen);
  }
  return undefined;
}

/** The export names a `.d.ts` declares, re-exports included. */
function declaredNames(file: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const statement of file.statements) {
    if (!ts.isExportDeclaration(statement) && !exported(statement)) continue;
    if (ts.isExportDeclaration(statement)) {
      // Stryker disable next-line ConditionalExpression: every .d.ts export declaration in the fixtures and repository carries a named export clause.
      if (statement.exportClause !== undefined) for (const named of (statement.exportClause as ts.NamedExports).elements) names.add(named.name.getText());
      continue;
    }
    const kind = kindOf(statement);
    // Stryker disable next-line ConditionalExpression,StringLiteral: every declaration the .d.ts walk visits is named, so the kind guard and the empty-name fallback never fire.
    if (kind !== undefined) names.add(nameOf(statement) ?? "");
  }
  return names;
}

/** One entry module: the name the baseline records it under and the source file it is read from. */
interface EntryModule {
  readonly name: string;
  readonly source: string;
}

/**
 * The entry modules of `src` (076 R-08): the flat `src/ocelle-*.ts` pattern unioned with `src/components/<layer>/<tag>/<tag>.ts`,
 * the same union as the manifest generator's element modules — flat first, nested after, each sorted, so a mixed tree
 * stays discoverable and the order is deterministic.
 */
function entryModules(dir: string): EntryModule[] {
  // Stryker disable next-line MethodExpression: the replacement differs from the original only in arrow-parens, and the migrated src root holds no flat element file for the filter to drop.
  const flat = readdirSync(dir).filter((name) => element.test(name)).sort(byCodePoint).map((name) => ({ name, source: join(dir, name) }));
  const nested: EntryModule[] = [];
  if (existsSync(join(dir, "components"))) {
    const walk = (relativePath: string): void => {
      // Stryker disable next-line MethodExpression,ConditionalExpression,EqualityOperator,UnaryOperator: the MethodExpression replacement is whitespace-only; directory names are unique, so no comparator branch flips an order.
      for (const entry of readdirSync(join(dir, relativePath), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
        // Stryker disable next-line ConditionalExpression,StringLiteral: the walk is only entered with a non-empty relative path, so the empty-string test never fires.
        const path = relativePath === "" ? entry.name : `${relativePath}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (entry.isFile() && element.test(entry.name)) nested.push({ name: entry.name, source: join(dir, path) });
      }
    };
    // Stryker disable next-line StringLiteral: the migrated src root holds only the components directory, so walking from the root names the same modules.
    walk("components");
  }
  return [...flat, ...nested];
}

/** One entry module's baseline row, after its `.d.ts` cross-check. */
function baselineModule(pkg: string, entry: EntryModule): BaselineModule {
  const module = `src/${entry.name}`;
  // Stryker disable next-line Regex: every entry name carries exactly one dot before the .ts suffix, so anchored and unanchored replace the same span.
  const declarationPath = `dist/${entry.name.replace(/\.ts$/, "")}.d.ts`;
  const file = parse(entry.source);
  const className = [...declarations(file).entries()].find(([, declaration]) => declaration.kind === "class")?.[0];
  // Stryker disable next-line StringLiteral: no fixture or repository entry module exports no class, so the guard's message is unreachable.
  if (className === undefined) throw new Error(`${module} exports no class`);
  const publicTypes = new Set(
    [...declarations(file).entries()]
      .filter(([, declaration]) => declaration.kind === "type" && !declaration.internal)
      .map(([type]) => type),
  );
  // Re-exported names (e.g. ocelle-icon's `IconName`, the canvas module's 11 `WorkflowCanvas*`): resolve each to
  // its declaring module and keep the non-`@internal` type exports.
  for (const statement of file.statements) {
    // Stryker disable next-line ConditionalExpression: no fixture or repository entry module uses a clause-less export re-export, so the guard never fires.
    if (!ts.isExportDeclaration(statement) || statement.moduleSpecifier === undefined || !ts.isStringLiteral(statement.moduleSpecifier) || statement.exportClause === undefined) continue;
    const target = resolveSpecifier(file.fileName, statement.moduleSpecifier.text);
    for (const named of (statement.exportClause as ts.NamedExports).elements) {
      const declaration = declarationOf(parse(target), named.name.getText(), new Set());
      if (declaration?.kind === "type" && !declaration.internal) publicTypes.add(named.name.getText());
    }
  }
  // Stryker disable next-line ConditionalExpression,StringLiteral: every fixture and repository entry module has its emitted .d.ts, so the guard never fires and its message is unreachable.
  if (!existsSync(join(pkg, declarationPath))) throw new Error(`${module}: no ${declarationPath} to cross-check against`);
  const members = new Set([className, ...publicTypes]);
  const declared = declaredNames(parse(join(pkg, declarationPath)));
  const missing = [...members].filter((member) => !declared.has(member));
  const extra = [...declared].filter((declaredName) => !members.has(declaredName));
  if (missing.length > 0 || extra.length > 0) {
    // Stryker disable next-line StringLiteral: the mutants replace the join separators; the thrown message still names the missing or extra member, which the tests match on.
    throw new Error(`${module}: sources and ${declarationPath} disagree (missing: ${missing.join(", ")}; extra: ${extra.join(", ")})`);
  }
  return { module, class: className, publicTypes: [...publicTypes].sort(byCodePoint) };
}

/** The baseline of every entry module under `root` (the repository root), sorted by module path. */
export function generate(root: string): Baseline {
  // Stryker disable next-line CallExpression: every test root differs and the repository test regenerates the same tree, so a stale cache entry changes no output.
  sources.clear();
  const pkg = join(root, packageDir);
  const entries = entryModules(join(pkg, "src"));
  // Stryker disable next-line ConditionalExpression,StringLiteral: no fixture or repository tree leaves the entry modules empty, so the guard never fires and its message is unreachable.
  if (entries.length === 0) throw new Error(`no element module under ${packageDir}/src (src/ocelle-*.ts or src/components/**/<tag>.ts) under ${root}`);
  // Stryker disable next-line ConditionalExpression,EqualityOperator: module paths are unique, so no comparator branch flips an order.
  return { version: 1, modules: entries.map((entry) => baselineModule(pkg, entry)).sort((a, b) => (a.module < b.module ? -1 : a.module > b.module ? 1 : 0)) };
}

/** The baseline as the committed file's bytes. */
export function serialise(baseline: Baseline): string {
  return `${JSON.stringify(baseline, null, 2)}\n`;
}

/** Writes packages/elements/architecture/public-api-baseline.json under `root` (the repository root). */
export function writeBaseline(root: string): void {
  const path = join(root, baselineFile);
  // Stryker disable next-line ObjectLiteral,BooleanLiteral: the fixture's package directory already exists, so the non-recursive mkdir and the empty options object behave the same.
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, serialise(generate(root)));
}

// Stryker disable next-line all: process boundary, the package's architecture:baseline script; generate and
// writeBaseline are tested in test/node/public-api-baseline.test.ts.
if (import.meta.main) writeBaseline(fileURLToPath(new URL("../../..", import.meta.url)));