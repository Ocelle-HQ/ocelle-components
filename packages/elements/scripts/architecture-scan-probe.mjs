// The dependency-graph probe of the co-location probe (065 RISK-005): a node script on the repository's TypeScript
// (a root devDependency) that parses every .ts under packages/elements/src and prints the import graph — every
// (importer, imported, kind) edge whose specifier names a source under src/ — as JSON on stdout, sorted. It proves
// the nested layout stays expressible as an AST edge set an architecture gate can read; it is not wired into any
// gate. Kinds: side-effect (a bare import), named, type (an `import type`), export and export-type (an
// `export … from`), dynamic (an `import(…)` with a string literal argument). Bare specifiers name packages, not
// graph nodes, and are left out.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const src = join(packageDir, "src");

/** Every .ts under `directory`, recursively. */
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sources(path) : entry.name.endsWith(".ts") ? [path] : [];
  });
}

/** The shipped-style source key of an existing source a specifier names, or undefined; `.ts` as written, else `.ts` and `/index.ts`. */
function resolve(from, specifier) {
  if (!/^\.{1,2}\//.test(specifier)) return undefined;
  const target = posix.normalize(posix.join(posix.dirname(from), specifier));
  if (!target.startsWith("src/")) return undefined;
  const candidates = target.endsWith(".ts") ? [target] : [`${target}.ts`, `${target}/index.ts`];
  return candidates.find((candidate) => existsSync(join(packageDir, candidate)));
}

const edges = [];
const add = (importer, specifier, kind) => {
  const imported = resolve(importer, specifier);
  if (imported !== undefined) edges.push({ importer, imported, kind });
};

for (const file of sources(src).sort()) {
  const importer = `src/${relative(src, file).split(sep).join("/")}`;
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.ES2024, true);
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const clause = statement.importClause;
      const kind = clause === undefined || (clause.name === undefined && clause.namedBindings === undefined) ? "side-effect" : clause.isTypeOnly ? "type" : "named";
      add(importer, statement.moduleSpecifier.text, kind);
    } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier !== undefined) {
      add(importer, statement.moduleSpecifier.text, statement.isTypeOnly ? "export-type" : "export");
    }
  }
  const walk = (node) => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;
      if (argument !== undefined && ts.isStringLiteral(argument)) add(importer, argument.text, "dynamic");
    }
    ts.forEachChild(node, walk);
  };
  walk(source);
}

edges.sort((a, b) => (a.importer < b.importer ? -1 : a.importer > b.importer ? 1 : a.imported < b.imported ? -1 : a.imported > b.imported ? 1 : a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
console.log(JSON.stringify([...new Map(edges.map((edge) => [JSON.stringify(edge), edge])).values()], null, 2));