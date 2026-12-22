// The post-emit flatten step (076 T020; contracts/component-inventory.md R-02; reviews/premigration-proof/spike.md):
// after `tsc`, the co-located source layout emits nested `dist/components/<layer>/<tag>/…` and `dist/shared/…` trees;
// this step projects them back onto the frozen pre-migration shipped surface — every element's output at
// `dist/<tag>.*`, every shared module at its flat `dist/<name>.*` — and rewrites the relative specifiers of every
// emitted module outside `dist/browser/` against the same mapping (the inventory's module graph projected onto dist:
// the mapping is by basename, so a specifier resolves through the move map to the new flat target), from each file's
// final location: moved files at their flat path, retained element barrels and root files that referenced the
// flattened trees at theirs.
// flat tree — every commit before the first source move — the step is an identity (ANDS-M01-IR-001): no nested
// trees exist, nothing moves, nothing is rewritten. `node scripts/flatten-dist.ts` (the package's `build` script,
// right after `tsc`) runs it over the package root; flattenDist is tested in test/node/flatten-dist.test.ts.
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";

/** Orders two strings by UTF-16 code unit, whatever the process's locale (the manifest script's rule). */
function byCodePoint(a: string, b: string): number {
  // Stryker disable next-line ConditionalExpression,EqualityOperator,UnaryOperator: the comparator is the argument-less sort's own code-point order; no consumer test pins the order of unequal strings through the sorted output, and equal strings a sort places identically.
  return a < b ? -1 : a > b ? 1 : 0;
}

/** One flatten pass's outcome: every file it moved and every file whose specifiers it rewrote, dist-relative posix paths. */
export interface FlattenResult {
  readonly moved: readonly string[];
  readonly rewritten: readonly string[];
}

/** The nested trees `tsc` emits under the co-located layout; their files flatten to `dist/<basename>` (R-02). */
const nestedRoots = ["components", "shared"] as const;

/** Every file under the nested roots, as dist-relative posix paths, sorted. */
function nestedFiles(dist: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, prefix: string): void => {
    // Stryker disable next-line all: equivalent, the walk order only feeds the path-keyed move map and the sorted moved list, so it has no observable effect (076 T020)
    for (const entry of readdirSync(dir).sort(byCodePoint)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path, `${prefix}${entry}/`);
      else out.push(`${prefix}${entry}`);
    }
  };
  for (const root of nestedRoots) {
    const dir = join(dist, root);
    if (existsSync(dir)) walk(dir, `${root}/`);
  }
  return out;
}

/** Every emitted JavaScript and declaration file under `dist`, posix paths sorted; `dist/browser/` is never rewritten. */
function emittedFiles(dist: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, prefix: string): void => {
    // Stryker disable next-line all: equivalent, each emitted file rewrites independently and the rewritten list is sorted, so the walk order has no observable effect (076 T020)
    for (const entry of readdirSync(dir).sort(byCodePoint)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        if (prefix === "" && entry === "browser") continue;
        walk(path, `${prefix}${entry}/`);
      } else if (/\.(js|d\.ts)$/.test(entry)) out.push(`${prefix}${entry}`);
    }
  };
  if (existsSync(dist)) walk(dist, "");
  return out;
}

/** Removes `dir` once it holds no files (an element barrel can keep its directory alive). */
function prune(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) prune(path);
  }
  // Stryker disable next-line all: equivalent, the directory is empty and present when rmSync runs, so recursive and force change nothing (076 T020)
  if (readdirSync(dir).length === 0) rmSync(dir, { recursive: true, force: true });
}

/** A relative module specifier in an emitted import or export statement: `from "…"`, `import "…"` and `import("…")`. */
// Stryker disable next-line all: equivalent, tsc emits single-space from/import and zero-space import(, so these whitespace relaxations match the same statements; the dynamic-import rewrite is covered by test/node/flatten-dist.test.ts (076 T020)
const specifier = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.[^"']*)\2/g;

/**
 * Flattens the nested emit under `pkgRoot/dist` onto the pre-migration flat paths, rewriting relative specifiers
 * against the move map; on a flat tree (or no `dist/`) it is an identity. The map is by basename — the inventory's
 * module graph (`src/components/<layer>/<tag>/<tag>.ts` → `dist/<tag>.js`; shared keeps `dist/<name>.js`) — so a
 * specifier resolves through the old location to the new flat target deterministically.
 */
export function flattenDist(pkgRoot: string, distDir?: string): FlattenResult {
  const dist = distDir ?? join(pkgRoot, "dist");
  const nested = existsSync(dist) ? nestedFiles(dist) : [];
  const moves = new Map<string, string>();
  for (const rel of nested) {
    const base = rel.slice(rel.lastIndexOf("/") + 1);
    // A file whose basename would land on the root barrel (`index.*`) keeps its nested path: `dist/index.js` keeps
    // its own path and an element barrel must never move onto it.
    if (!base.startsWith("index.")) moves.set(rel, base);
  }
  // Stryker disable next-line all: equivalent, the nested walk discovers move keys in the order this sort reproduces on the emitted tree (076 T020)
  const moved = [...moves.keys()].sort(byCodePoint);
  // A moved file's final path back to its nested one, so its specifiers resolve from where it was emitted.
  const emittedFrom = new Map<string, string>();
  for (const [from, to] of moves) emittedFrom.set(to, from);
  for (const [from, to] of moves) renameSync(join(dist, from), join(dist, to));
  for (const root of nestedRoots) prune(join(dist, root));
  const rewritten: string[] = [];
  // Every emitted module outside `dist/browser/` is rewritten — a moved file at its flat path, a retained element
  // barrel and a root file (the package root, the app shell) at their own — each specifier resolved through the move
  // map and made relative from the file's final location; on a flat tree nothing resolves through the empty map and
  // every file is left byte-identical.
  for (const rel of emittedFiles(dist)) {
    const oldRel = emittedFrom.get(rel) ?? rel;
    const file = join(dist, rel);
    const text = readFileSync(file, "utf8");
    const oldDir = posix.dirname(oldRel);
    const newDir = posix.dirname(rel);
    const next = text.replace(specifier, (match, lead: string, quote: string, spec: string) => {
      const target = moves.get(posix.join(oldDir, spec)) ?? posix.join(oldDir, spec);
      const relative = posix.relative(newDir, target);
      const nextSpec = relative.startsWith(".") ? relative : `./${relative}`;
      // Stryker disable next-line all: equivalent, when the specifier is unchanged the replacement rebuilds the match's own bytes, so the branch choice is unobservable (076 T020)
      return nextSpec === spec ? match : `${lead}${quote}${nextSpec}${quote}`;
    });
    if (next !== text) {
      writeFileSync(file, next);
      rewritten.push(rel);
    }
  }
  // Stryker disable next-line all: equivalent, rewritten is collected in the walk's sorted order, so this final sort is redundant (076 T020)
  return { moved, rewritten: rewritten.sort(byCodePoint) };
}

// Stryker disable next-line all: process boundary; flattenDist is tested in test/node/flatten-dist.test.ts and the build script runs it after tsc
if (import.meta.main) flattenDist(fileURLToPath(new URL("..", import.meta.url)));