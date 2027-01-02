// The W2 staging transform (076 tasks T010-T013; contracts/build-mechanism.md § Pipeline; research.md R-03/R-13;
// data-model.md § ShippedMapping): generates the flat build tree the package compiles from, so `dist/` keeps today's
// exact file names and import graph on the nested-capable source tree. `node scripts/flatten-for-build.ts` stages
// packages/elements/src into packages/elements/.staging (gitignored; component barrels, extracted `*.styles.ts`
// files, co-located tests/scenarios/fixtures/stories are never staged); `--staging-dir <path>` stages elsewhere;
// `--fixup-maps` rewrites every emitted `dist/*.js.map` `sources` entry from its staging path to the real source
// path (the inverse of ShippedMapping, the one documented deviation from the flat baseline maps). The staged element
// module of a styled element is reconstructed exactly to its baseline bytes from the styles file's
// `@ocelle-styles-record` header (R-13: the original lit import verbatim + its restore anchor, the
// identifier→fragment map, the anchored fragments); any record mismatch, basename collision or unmapped relative
// specifier is a transform error (non-zero exit, no `dist/` write). Usage:
// node scripts/flatten-for-build.ts [--staging-dir <path>] | --fixup-maps [--staging-dir <path>]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** A staged module: its real source and its flat staging-tree path, both package-relative posix. */
export interface StagedModule {
  /** The real source path, package-relative posix, e.g. `src/components/atoms/button/ocelle-button.ts`. */
  readonly source: string;
  /** The staging-tree path, package-relative posix, e.g. `src/ocelle-button.ts`. */
  readonly staged: string;
}

export interface FlattenOptions {
  /** The package directory (`packages/elements`); its `src` is staged. */
  readonly packageDir: string;
  /** The staging directory; defaults to `<packageDir>/.staging`. */
  readonly stagingDir?: string | undefined;
}

export interface FlattenResult {
  /** Every staged module, sorted by staged path. */
  readonly modules: readonly StagedModule[];
}

export interface FixupOptions {
  readonly packageDir: string;
  readonly stagingDir?: string | undefined;
  /** The emitted-dist directory; defaults to `<packageDir>/dist`. */
  readonly distDir?: string | undefined;
}

export interface MainOptions {
  readonly packageDir?: string | undefined;
  readonly stagingDir?: string | undefined;
  readonly distDir?: string | undefined;
}

/** One anchored fragment of a styles record: the verbatim block re-inserted before its anchor line. */
interface AnchoredFragment {
  readonly text: string;
  readonly anchor: string;
}

/** The `@ocelle-styles-record` header of a styles file (R-13; PLAN-ARCHITECTURE-2-001). */
interface StylesRecord {
  /** The original lit import statement, verbatim. */
  readonly import: string;
  /** `replace`: the anchor line is the migrated lit import and takes the recorded statement; `insert`: the recorded statement goes ahead of the anchor line. */
  readonly mode: "replace" | "insert";
  /** The verbatim line of the migrated element module that marks the restore position. */
  readonly anchor: string;
  /** Identifier → verbatim fragment; each recorded identifier is replaced by its fragment. */
  readonly fragments: Readonly<Record<string, string>>;
  /** The anchored fragments, re-inserted in listed order, each immediately before its anchor line. */
  readonly anchored: readonly AnchoredFragment[];
}

/** The src walk's staging plan: every staged module plus the source→staged lookup the specifier rewrites resolve through. */
interface Mapping {
  readonly modules: readonly StagedModule[];
  readonly bySource: ReadonlyMap<string, string>;
}

const COMPONENT_FILE = /^src\/components\/(?:atoms|molecules|organisms|templates)\/[^/]+\/[^/]+\.ts$/;
const COMPONENT_BARREL = /^src\/components\/(?:atoms|molecules|organisms|templates)\/([^/]+)\/index\.ts$/;
const STYLES_IMPORT = /\bfrom\s+"\.[^"]*\.styles\.ts"/;
const TEST_LIKE = /\.(test|scenarios|stories)\.ts$/;
const RECORD_LINE = /^\s*\*?\s*@ocelle-styles-record\s+(\{.*\})\s*$/;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)("(\.[^"]*)")/g;

/** The src tree's staging plan (contracts/build-mechanism.md § Pipeline step 1): barrels, styles files, test-like
 * files and fixture trees are never staged; everything else stages at `src/<basename>`; two staged files with one
 * basename is a build error. */
function mapping(packageDir: string): Mapping {
  const src = join(packageDir, "src");
  const modules: StagedModule[] = [];
  const byBasename = new Map<string, string[]>();
  const visit = (dir: string, rel: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const name = rel === "" ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        visit(join(dir, entry.name), name);
        continue;
      }
      if (!entry.name.endsWith(".ts")) continue;
      const parts = name.split("/");
      let staged: string | undefined;
      if (parts[0] === "components") {
        if (parts.length > 4) continue; // fixtures/<...> and any deeper tree are never staged.
        if (parts.length < 4) throw new Error(`invalid src layout: ${name} is not a component module path`);
        // Stryker disable next-line StringLiteral: unreachable fallback — the tier guard above leaves parts.length at exactly 4, so parts[3] is always the captured leaf.
        const leaf = parts[3] ?? "";
        if (leaf === "index.ts" || leaf.endsWith(".styles.ts") || TEST_LIKE.test(leaf)) continue;
        staged = `src/${leaf}`;
      } else if (parts[0] === "shared") {
        if (parts.length !== 2) throw new Error(`invalid src layout: ${name} sits below src/shared`);
        // Stryker disable next-line StringLiteral: unreachable fallback — the shared-tier guard above forces parts.length to 2, so parts[1] is always the captured name.
        staged = `src/${parts[1] ?? ""}`;
      } else if (parts.length === 1) {
        staged = `src/${name}`;
      } else {
        throw new Error(`invalid src layout: ${name} sits below an unknown src directory`);
      }
      const clash = byBasename.get(staged.slice("src/".length));
      if (clash === undefined) byBasename.set(staged.slice("src/".length), [name]);
      else clash.push(name);
      modules.push({ source: `src/${name}`, staged });
    }
  };
  visit(src, "");
  for (const [basename, sources] of byBasename) {
    if (sources.length > 1) {
      throw new Error(`basename collision: src/${basename} is staged from ${sources.join(" and ")}`);
    }
  }
  // Stryker disable next-line ConditionalExpression,EqualityOperator: staged keys are unique (a basename collision throws first), so the comparator's equality branch is unreachable and its comparison mutants are only observable through output order; the record is blanket because mutant names are per-line. The not-recorded UnaryOperator and MethodExpression mutants are killed by the directory-order-reversed component fixture test — the root-file sorted test cannot kill them, a name-ordered readdir already returns that scan in staged order.
  modules.sort((a, b) => (a.staged < b.staged ? -1 : a.staged > b.staged ? 1 : 0));
  return { modules, bySource: new Map(modules.map(({ source, staged }) => [source, staged])) };
}

/** Joins a posix directory and a relative specifier, resolving `.` and `..` segments. */
function resolvePosix(from: string, spec: string): string {
  const out: string[] = [];
  for (const part of `${from}/${spec}`.split("/")) {
    // Stryker disable next-line ConditionalExpression,StringLiteral: split parts are never empty, so the empty-part guard and its operand mutants are unreachable; the blanket record is accepted although the "." guard is exercised by the specifier-resolution tests.
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

/** The staged sibling a component barrel resolves to (`./ocelle-<short>.ts`), or undefined for a non-barrel target. */
function barrelStaged(target: string): string | undefined {
  const short = COMPONENT_BARREL.exec(target)?.[1];
  return short === undefined ? undefined : `./ocelle-${short}.ts`;
}

/** Rewrites every relative specifier of a module to its staged sibling (`./<staged>.ts`); an unmapped shape is an error. */
function rewriteSpecifiers(text: string, source: string, bySource: ReadonlyMap<string, string>): string {
  return text.replace(SPECIFIER, (_match, prefix: string, _quoted: string, spec: string) => {
    const target = resolvePosix(dirname(source), spec);
    const barrel = barrelStaged(target);
    if (barrel !== undefined) return `${prefix}"${barrel}"`;
    const staged = bySource.get(target);
    if (staged === undefined) {
      throw new Error(`unmapped specifier: ${source} imports ${spec}, which resolves to no staged module`);
    }
    return `${prefix}"./${staged.slice("src/".length)}"`;
  });
}

/** The styles file beside a component element module, when the layout places one there. */
function stylesSibling(source: string): string | undefined {
  return COMPONENT_FILE.test(source) ? source.replace(/\.ts$/, ".styles.ts") : undefined;
}

/** Parses and validates the `@ocelle-styles-record` header of a styles file. */
function parseStylesRecord(text: string, stylesSource: string): StylesRecord {
  const line = text.split("\n").map((entry) => RECORD_LINE.exec(entry)).find((match) => match !== null);
  if (line === undefined) throw new Error(`styles record missing in ${stylesSource}`);
  let record: unknown;
  try {
    // Stryker disable next-line StringLiteral: the RECORD_LINE regex always captures group 1, so the parse fallback is dead code.
    record = JSON.parse(line[1] ?? "");
  } catch {
    throw new Error(`styles record is not valid JSON in ${stylesSource}`);
  }
  // Stryker disable next-line ConditionalExpression,LogicalOperator,StringLiteral: RECORD_LINE captures only a {...} object literal, so JSON.parse always yields a non-null object here and the not-an-object guard is dead code — its throw's template literal can never execute, and the operand mutants are unreachable under any input; the blanket StringLiteral record is accepted although the line's "object" literal mutant is killed by the valid-record tests.
  if (typeof record !== "object" || record === null) throw new Error(`styles record mismatch in ${stylesSource}: not an object`);
  const fields = record as Record<string, unknown>;
  const fail: (what: string) => never = (what) => {
    throw new Error(`styles record mismatch in ${stylesSource}: ${what}`);
  };
  if (typeof fields.import !== "string" || fields.import.length === 0) fail("import must be a non-empty string");
  // Stryker disable next-line ConditionalExpression: the typeof guard is redundant — any non-string mode also fails the replace/insert membership check, so dropping its operand cannot change the outcome.
  if (typeof fields.mode !== "string" || (fields.mode !== "replace" && fields.mode !== "insert")) fail("mode must be 'replace' or 'insert'");
  if (typeof fields.anchor !== "string") fail("anchor must be a string");
  if (typeof fields.fragments !== "object" || fields.fragments === null || Array.isArray(fields.fragments)) fail("fragments must be an object");
  if (!Array.isArray(fields.anchored)) fail("anchored must be an array");
  for (const [ident, fragment] of Object.entries(fields.fragments as Record<string, unknown>)) {
    if (!IDENTIFIER.test(ident)) fail(`fragment identifier ${ident} is not an identifier`);
    if (typeof fragment !== "string") fail(`fragment ${ident} must be a string`);
  }
  for (const entry of fields.anchored as readonly unknown[]) {
    if (typeof entry !== "object" || entry === null) fail("each anchored entry must be an object");
    const anchored = entry as Record<string, unknown>;
    if (typeof anchored.text !== "string" || typeof anchored.anchor !== "string") fail("each anchored entry needs a text and an anchor string");
  }
  return {
    import: fields.import,
    mode: fields.mode,
    anchor: fields.anchor,
    fragments: fields.fragments as Record<string, string>,
    anchored: fields.anchored as readonly AnchoredFragment[],
  };
}

/** The unique line index of `anchor`, failing loudly when it is absent or not unique (a record mismatch). */
function uniqueLine(lines: readonly string[], anchor: string, source: string): number {
  // Stryker disable next-line UnaryOperator: found is always overwritten when count is at least 1, and count of 0 throws before the initial value is observable.
  let found = -1;
  let count = 0;
  lines.forEach((line, index) => {
    if (line === anchor) {
      found = index;
      count += 1;
    }
  });
  if (count === 0) throw new Error(`record mismatch: anchor ${JSON.stringify(anchor)} not found in ${source}`);
  if (count > 1) throw new Error(`record mismatch: anchor ${JSON.stringify(anchor)} is not unique in ${source}`);
  return found;
}

/** Reconstructs the baseline element module exactly from the styles record (R-13): the styles import is removed,
 * each recorded identifier is replaced by its verbatim fragment, each anchored fragment is re-inserted in listed
 * order immediately before its anchor line, and the recorded original lit import statement is restored verbatim —
 * `css` back at its original binding position for the combined-import elements, the standalone line re-inserted at
 * its anchor for dialog/drawer. Any record mismatch fails loudly. */
function reconstruct(elementText: string, elementSource: string, stylesText: string, stylesSource: string): string {
  const record = parseStylesRecord(stylesText, stylesSource);
  const lines = elementText.split("\n");
  // Stryker disable next-line UnaryOperator: importAt is always overwritten when exactly one styles import exists, and any other count throws before the initial value is observable.
  let importAt = -1;
  let importCount = 0;
  lines.forEach((line, index) => {
    if (STYLES_IMPORT.test(line)) {
      importAt = index;
      importCount += 1;
    }
  });
  if (importCount !== 1) {
    throw new Error(`record mismatch: expected exactly one styles import in ${elementSource}, found ${String(importCount)}`);
  }
  lines.splice(importAt, 1);
  let text = lines.join("\n");
  for (const [ident, fragment] of Object.entries(record.fragments)) {
    // Stryker disable next-line StringLiteral: the occurrence count only feeds the zero check, so a first-occurrence-only match is equivalent here; the blanket record is accepted although the template mutant is exercised by the absent-identifier test.
    const occurrences = text.match(new RegExp(`\\b${ident}\\b`, "g"))?.length ?? 0;
    if (occurrences === 0) throw new Error(`record mismatch: fragment identifier ${ident} not found in ${elementSource}`);
    text = text.replace(new RegExp(`\\b${ident}\\b`, "g"), () => fragment);
  }
  const anchoredLines = text.split("\n");
  for (const { text: block, anchor } of record.anchored) {
    anchoredLines.splice(uniqueLine(anchoredLines, anchor, elementSource), 0, ...block.split("\n"));
  }
  const anchorIndex = uniqueLine(anchoredLines, record.anchor, elementSource);
  if (record.mode === "replace") anchoredLines[anchorIndex] = record.import;
  else anchoredLines.splice(anchorIndex, 0, record.import);
  return anchoredLines.join("\n");
}

/** Stages the package's src tree into the staging directory; throws on a record mismatch, a basename collision or an unmapped specifier. */
export function flattenForBuild(options: FlattenOptions): FlattenResult {
  const { packageDir } = options;
  const { modules, bySource } = mapping(packageDir);
  const stagingDir = options.stagingDir ?? join(packageDir, ".staging");
  rmSync(stagingDir, { recursive: true, force: true });
  mkdirSync(join(stagingDir, "src"), { recursive: true });
  for (const module of modules) {
    let text = readFileSync(join(packageDir, module.source), "utf8");
    const styles = stylesSibling(module.source);
    if (styles !== undefined && existsSync(join(packageDir, styles))) {
      text = reconstruct(text, module.source, readFileSync(join(packageDir, styles), "utf8"), styles);
    }
    writeFileSync(join(stagingDir, module.staged), rewriteSpecifiers(text, module.source, bySource));
  }
  return { modules };
}

/** Rewrites every emitted `dist/*.js.map` `sources` entry from its staging path to the real source path (the inverse
 * of ShippedMapping); an entry that matches no staged module leaks a staging path and fails loudly. */
export function fixupMapSources(options: FixupOptions): void {
  const { packageDir } = options;
  const { modules } = mapping(packageDir);
  const stagingDir = options.stagingDir ?? join(packageDir, ".staging");
  const distDir = options.distDir ?? join(packageDir, "dist");
  const byStaged = new Map(modules.map(({ source, staged }) => [join(stagingDir, staged), join(packageDir, source)]));
  // Stryker disable next-line MethodExpression: each dist map is rewritten independently, so the readdir entry order cannot change any file's content — the sort is unobservable; the blanket record is accepted although the filter and endsWith mutants are exercised by the dist-sibling test.
  for (const name of readdirSync(distDir).filter((entry) => entry.endsWith(".js.map")).sort()) {
    const path = join(distDir, name);
    const map: Record<string, unknown> = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
    if (!Array.isArray(map.sources)) throw new Error(`${name} is not a source map with sources`);
    map.sources = (map.sources as string[]).map((entry) => {
      const real = byStaged.get(normalize(join(distDir, entry)));
      if (real === undefined) throw new Error(`map sources entry ${entry} in ${name} matches no staged module`);
      return relative(distDir, real).split(sep).join("/");
    });
    writeFileSync(path, JSON.stringify(map));
  }
}

/** CLI: stages the tree (default) or fixes the emitted maps' sources; 0 on success, non-zero on a transform error. */
export function main(argv: readonly string[], options?: MainOptions): number {
  let fixup = false;
  let stagingDir: string | undefined;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--fixup-maps") {
      fixup = true;
    } else if (arg === "--staging-dir") {
      stagingDir = argv[i + 1];
      if (stagingDir === undefined) {
        process.stderr.write("flatten-for-build: --staging-dir requires a path\n");
        return 2;
      }
      i += 1;
    } else {
      process.stderr.write(
        // Stryker disable next-line StringLiteral: argv elements are never nullish, so the empty-argument fallback is dead code; the blanket record is accepted although the template mutant is exercised by the unknown-argument test.
        `flatten-for-build: unknown argument ${arg ?? ""}\nusage: node scripts/flatten-for-build.ts [--staging-dir <path>] | --fixup-maps [--staging-dir <path>]\n`,
      );
      return 2;
    }
  }
  const packageDir = options?.packageDir ?? fileURLToPath(new URL("..", import.meta.url));
  try {
    if (fixup) {
      fixupMapSources({ packageDir, stagingDir, distDir: options?.distDir });
      return 0;
    }
    const result = flattenForBuild({ packageDir, stagingDir });
    process.stdout.write(`flatten-for-build: staged ${String(result.modules.length)} modules\n`);
    return 0;
  } catch (error) {
    process.stderr.write(`flatten-for-build: ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

// Stryker disable next-line all: process boundary, covered by test/node/flatten.test.ts
if (import.meta.main) process.exitCode = main(process.argv.slice(2));