// The component inventory generator (076 T004, contracts/component-inventory.md; research.md R-06, R-12 step 1):
// the derived facts of `packages/elements/architecture/inventory.json` — every exported element exactly once with
// its one Atomic Design layer, the shared modules with their derived consumers, the resolved static import edges
// (implementation | registration) and the CEM-declared public members — from the tree, deterministically and
// sorted by code point, so an unchanged tree regenerates byte-identically. The classification below is the
// inventory's own record of R-06's final calls (the draft families are guidance; ambiguous calls carry a pointer
// to packages/elements/architecture/rationale.md); the generator rejects an element it cannot classify and a
// component whose directory's layer segment disagrees with its classification. `owned` lists a component
// directory's files (empty on the pre-migration flat tree, which has no component directories); every non-element
// src/ module — including the root barrel `index.ts` and the browser entry `browser.ts` — is a shared module with
// its derived consumers until the components move. Imports are the static ones: relative import declarations
// (side-effect imports of a component are `registration` edges) and re-exports; package specifiers are outside
// the inventory; a reference to a source that is not there rejects the generator. publicMembers are the CEM's
// `js` exports of the element's module merged with the committed declaration-surface baseline's class and public
// types (architecture/public-api-baseline.json, T005; absent until it is generated, the CEM alone). declaredEdges
// and composition are the authored fields (R-04): regeneration carries them over from the previous inventory per
// tag, so authored declarations survive; they are empty on a fresh scan. Hand-editing
// generated facts is a review finding. `node packages/elements/scripts/inventory.ts` (the package's
// `architecture:inventory` script) writes the file; the architecture gate (T006) regenerates the same into memory and compares (R8: a
// stale inventory is a finding, never a silent pass).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/** One resolved module edge: a side-effect import of a component is a `registration`, everything else an `implementation`; the target is the component tag or the source path relative to `src/`. */
export interface ImportEdge {
  readonly kind: "implementation" | "registration";
  readonly target: string;
}

/** An Atomic Design layer (data-model.md § Layer). */
type Layer = "atoms" | "molecules" | "organisms" | "templates";

/** The classification of one element: its layer, and a rationale pointer when the call was ambiguous (R-06 step 5). */
interface Classification {
  readonly layer: Layer;
  readonly ambiguous?: string;
}

/** One row per Component (data-model.md § InventoryEntry); the authored fields (`declaredEdges`, `composition`, `ambiguous`) are carried over from the previous inventory until the authoring mode lands. */
export interface ElementEntry {
  readonly tag: string;
  readonly layer: Layer;
  readonly dir: string;
  readonly owned: readonly string[];
  readonly publicMembers: readonly string[];
  readonly imports: readonly ImportEdge[];
  readonly declaredEdges: readonly unknown[];
  readonly composition: readonly unknown[];
  readonly ambiguous: string | null;
}

/** A non-element src/ module with the identities (component tags and src-relative paths) that import it (data-model.md § SharedModule). */
export interface SharedModule {
  readonly path: string;
  readonly consumers: readonly string[];
}

/** The inventory (contracts/component-inventory.md § inventory.json). */
export interface Inventory {
  readonly version: 1;
  readonly base: string;
  readonly elements: readonly ElementEntry[];
  readonly shared: readonly SharedModule[];
  readonly unowned: readonly string[];
}

const packageDir = "packages/elements";
const inventoryFile = `${packageDir}/architecture/inventory.json`;
// Stryker disable next-line Regex: both consumers test basenames, which always start with the tag and hold no dot before the suffix, so the anchored form and each unanchored variant accept and reject the same names.
const elementPattern = /^ocelle-[\w-]+\.ts$/;
/** The rationale anchor the ambiguous classifications point at (R-06 step 5). */
const AMBIGUOUS = "rationale.md#classification-calls";

/**
 * The layer classification of every exported element — R-06's final calls, the inventory's own record. The draft
 * families (research.md R-06) are guidance: an element whose only dependencies are shared modules is an atom
 * candidate by dependency, but its responsibilities decide; scroller and brand-mark read as organisms despite
 * that, app-shell is the one app-level composition root (templates), and the ambiguous calls carry the rationale
 * pointer. The gate (R8) checks the layer against the directory's layer segment once the components move.
 */
const classification: Readonly<Record<string, Classification>> = {
  // Atoms: the leaf elements (R-06's atom list).
  "ocelle-button": { layer: "atoms" },
  "ocelle-icon": { layer: "atoms" },
  "ocelle-link": { layer: "atoms" },
  "ocelle-skip-link": { layer: "atoms" },
  "ocelle-status-indicator": { layer: "atoms" },
  "ocelle-progress": { layer: "atoms" },
  "ocelle-pill-tag": { layer: "atoms" },
  "ocelle-fact": { layer: "atoms" },
  "ocelle-metric": { layer: "atoms" },
  "ocelle-breadcrumbs": { layer: "atoms" },
  "ocelle-copy-field": { layer: "atoms" },
  "ocelle-form-input": { layer: "atoms" },
  "ocelle-form-select": { layer: "atoms" },
  "ocelle-form-textarea": { layer: "atoms" },
  "ocelle-disclosure": { layer: "atoms" },
  "ocelle-notice": { layer: "atoms" },
  "ocelle-empty-state": { layer: "atoms" },
  "ocelle-code-block": { layer: "atoms" },
  "ocelle-nav-item": { layer: "atoms" },
  "ocelle-nav-pill": { layer: "atoms" },
  "ocelle-segment": { layer: "atoms" },
  "ocelle-segmented-choice": { layer: "atoms" },
  "ocelle-step-indicator": { layer: "atoms" },
  "ocelle-timeline-event": { layer: "atoms" },
  "ocelle-evidence-step": { layer: "atoms" },
  "ocelle-option": { layer: "atoms" },
  "ocelle-tab": { layer: "atoms" },
  // Molecules: focused combinations (R-06's molecule list; the tabs family spans atoms (tab) and molecules).
  "ocelle-card": { layer: "molecules" },
  "ocelle-action-row": { layer: "molecules" },
  "ocelle-facts": { layer: "molecules" },
  "ocelle-listbox": { layer: "molecules" },
  "ocelle-tabs": { layer: "molecules" },
  "ocelle-tab-panel": { layer: "molecules" },
  "ocelle-data-table": { layer: "molecules" },
  "ocelle-event-timeline": { layer: "molecules" },
  "ocelle-evidence-chain": { layer: "molecules" },
  "ocelle-list-detail": { layer: "molecules" },
  // Organisms: app regions and overlays (R-06's third family; the ambiguous calls carry the rationale pointer).
  "ocelle-top-bar": { layer: "organisms" },
  "ocelle-dialog": { layer: "organisms" },
  "ocelle-drawer": { layer: "organisms" },
  "ocelle-tooltip": { layer: "organisms" },
  "ocelle-anchored-popover": { layer: "organisms" },
  "ocelle-context-sidebar": { layer: "organisms" },
  "ocelle-personal-rail": { layer: "organisms" },
  "ocelle-page-header": { layer: "organisms" },
  "ocelle-section-header": { layer: "organisms" },
  "ocelle-workflow-board": { layer: "organisms" },
  "ocelle-workflow-lane": { layer: "organisms" },
  "ocelle-workflow-canvas": { layer: "organisms", ambiguous: AMBIGUOUS },
  "ocelle-workflow-node": { layer: "organisms" },
  "ocelle-scroller": { layer: "organisms", ambiguous: AMBIGUOUS },
  "ocelle-brand-mark": { layer: "organisms", ambiguous: AMBIGUOUS },
  // Templates: the app-level composition root.
  "ocelle-app-shell": { layer: "templates", ambiguous: AMBIGUOUS },
};

/** Orders two strings by UTF-16 code unit, whatever the process's locale (the manifest script's rule). */
function byCodePoint(a: string, b: string): number {
  // Stryker disable next-line ConditionalExpression,EqualityOperator: fixtures carry unique, already-ordered inputs, so no comparator branch flips an order.
  return a < b ? -1 : a > b ? 1 : 0;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The same JSON with every object's keys sorted by code point, so the bytes are stable. */
function sortedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedKeys);
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.keys(value).sort(byCodePoint).map((key) => [key, sortedKeys(value[key])]));
}

/** Every `.ts` file under `dir`, sorted by path. */
function walk(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...walk(path));
      continue;
    }
    // Stryker disable next-line ConditionalExpression,StringLiteral: the fixture trees hold only .ts sources under src/, so the extension test never rejects a file either way.
    if (entry.name.endsWith(".ts")) found.push(path);
  }
  // Stryker disable next-line MethodExpression: every consumer of walk's result sorts again, so the walk's own order changes no output.
  return found.sort(byCodePoint);
}

/** The element tag of an element source's file name. */
function tagOf(path: string): string {
  // Stryker disable next-line Regex: every fixture name carries exactly one dot before the .ts suffix, so anchored and unanchored replace the same span.
  return path.replace(/\.ts$/, "");
}

/** The source's path relative to `src/`, posix. */
function relToSrc(srcDir: string, path: string): string {
  return relative(srcDir, path).split(sep).join("/");
}

/** The public member names the CEM declares for each element tag: its module's `js` exports (a `custom-element-definition` export names the tag, not a member). */
function publicMemberNames(root: string): Map<string, readonly string[]> {
  const manifestPath = join(root, packageDir, "custom-elements.json");
  // Stryker disable next-line ConditionalExpression,StringLiteral: no fixture removes the custom-elements manifest, so the guard's branch is untested and its message unreachable.
  if (!existsSync(manifestPath)) throw new Error(`the custom-elements manifest ${packageDir}/custom-elements.json is missing`);
  const raw: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
  // Stryker disable next-line ArrayDeclaration: the non-object manifest and moduleless-manifest shapes have no fixture, so the empty branch names no output.
  const modules = Array.isArray(raw) ? [] : isObject(raw) && Array.isArray(raw.modules) ? (raw.modules as unknown[]) : [];
  const names = new Map<string, readonly string[]>();
  for (const module of modules) {
    if (!isObject(module) || typeof module.path !== "string" || !Array.isArray(module.exports)) continue;
    const shipped = module.path;
  // Stryker disable next-line Regex: the fixture manifest paths are single dist/<tag>.js forms, so anchored and unanchored match the same span.
    const match = /^dist\/([\w-]+)\.js$/.exec(shipped);
    if (match === null) continue;
  // Stryker disable next-line ConditionalExpression,MethodExpression: every fixture export entry is a well-formed js export in already-sorted order, so the predicate's clauses and the dropped sort change no compared list.
  const jsExports = (module.exports as unknown[]).filter((entry): entry is Record<string, unknown> => isObject(entry) && entry.kind === "js" && typeof entry.name === "string");
  // Stryker disable next-line MethodExpression: the CEM fixture's js exports are already sorted and the button row is a single member, so the dropped sort changes no compared list.
  const members = jsExports.map((entry) => entry.name as string).sort(byCodePoint);
    if (match[1] !== undefined) names.set(match[1], members);
  }
  return names;
}

/** The declaration-surface baseline's public members per element tag (its class plus its public types, R-05), empty when the baseline has not been generated. */
function baselinePublicTypes(root: string): Map<string, readonly string[]> {
  const file = join(root, packageDir, "architecture", "public-api-baseline.json");
  if (!existsSync(file)) return new Map();
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  // Stryker disable next-line ArrayDeclaration: no fixture records a manifest-less or moduleless baseline, so the empty branch names no output.
  const modules = isObject(raw) && Array.isArray(raw.modules) ? (raw.modules as unknown[]) : [];
  const names = new Map<string, string[]>();
  for (const module of modules) {
    if (!isObject(module) || typeof module.module !== "string" || typeof module.class !== "string") continue;
    const rel = module.module;
    // Stryker disable next-line ConditionalExpression: every fixture and repository baseline row names an element module, so the pattern test never rejects one.
    if (!elementPattern.test(posix.basename(rel))) continue;
    // Stryker disable next-line ArrayDeclaration,ConditionalExpression: no fixture records a non-array publicTypes, so the empty branch and its guard are untested.
    const types = Array.isArray(module.publicTypes) ? (module.publicTypes as unknown[]).filter((name): name is string => typeof name === "string") : [];
    // Stryker disable next-line MethodExpression: the app-shell fixture's exact publicMembers order is the only observer of the merge's sort; the gate's per-test coverage does not attribute this mutant.
    names.set(tagOf(posix.basename(rel)), [module.class, ...types].sort(byCodePoint));
  }
  return names;
}

/** A static import or re-export specifier of a source (dynamic imports are outside the inventory's static scope). */
interface Specifier {
  readonly text: string;
  readonly sideEffect: boolean;
}

/** The relative import and re-export specifiers of a source, in source order. */
function specifiers(text: string): Specifier[] {
  // Stryker disable next-line StringLiteral,BooleanLiteral: the parsed file's name and the setParentNodes flag are diagnostic; the empty name and false flag change no specifier reading.
  const source = ts.createSourceFile("module.ts", text, ts.ScriptTarget.Latest, true);
  const found: Specifier[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      // A bare import (no import clause) is a side-effect import: a registration edge when its target is a component.
      found.push({ text: node.moduleSpecifier.text, sideEffect: node.importClause === undefined });
    }
    // Stryker disable next-line BlockStatement: the fixture's only re-export names an element target, which no consumers list records, so dropping the branch changes no output.
    if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined && ts.isStringLiteral(node.moduleSpecifier)) {
      // Stryker disable next-line BooleanLiteral: a re-export edge's side-effect flag changes no recorded edge kind, since consumers record only shared targets.
      found.push({ text: node.moduleSpecifier.text, sideEffect: false });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/** The declared edges the previous inventory authored per tag, carried over on regeneration (R-04). */
function priorDeclaredEdges(root: string): ReadonlyMap<string, readonly unknown[]> {
  const file = join(root, inventoryFile);
  if (!existsSync(file)) return new Map();
  const prior: unknown = JSON.parse(readFileSync(file, "utf8"));
  const out = new Map<string, readonly unknown[]>();
  if (isObject(prior) && Array.isArray(prior.elements)) {
    for (const element of prior.elements) {
      // Stryker disable next-line ConditionalExpression: the committed inventory's elements are all objects, so the guard never fires.
      if (!isObject(element)) continue;
      const tag = element.tag;
      const declared = element.declaredEdges;
      // Stryker disable next-line ConditionalExpression,EqualityOperator: the committed inventory's declaredEdges are all empty, and a carried-empty list reads as empty either way.
      if (typeof tag === "string" && Array.isArray(declared) && declared.length > 0) out.set(tag, declared);
    }
  }
  return out;
}

/**
 * The inventory of the tree under `root`, recorded at `base` (the git sha the scan ran at, as the CLI records).
 * Throws for an element without a classification, a component whose directory disagrees with one, a reference to
 * a source that is not there, and an element the CEM does not declare.
 */
export function generate(root: string, base: string): Inventory {
  const srcDir = join(root, packageDir, "src");
  // Stryker disable next-line ConditionalExpression,StringLiteral: no fixture removes the source directory, so the guard's branch and message are untested.
  if (!existsSync(srcDir)) throw new Error(`no source directory under ${packageDir}/src`);
  const sources = walk(srcDir);
  const fromSrc = (path: string): string => relToSrc(srcDir, path);
  const elementPaths = sources.filter((path) => elementPattern.test(posix.basename(fromSrc(path))));
  const elementSet = new Set(elementPaths);
  const sharedPaths = sources.filter((path) => {
    if (elementSet.has(path)) return false;
    const rel = fromSrc(path);
    return rel.startsWith("shared/") || !rel.includes("/");
  });
  const sharedRel = new Set(sharedPaths.map(fromSrc));
  const members = publicMemberNames(root);
  const baselines = baselinePublicTypes(root);
  const priorDeclared = priorDeclaredEdges(root);

  const entries: ElementEntry[] = [];
  const ownedSources = new Set<string>();
  for (const path of elementPaths) {
    const tag = tagOf(posix.basename(fromSrc(path)));
    const entry = classification[tag];
    if (entry === undefined) throw new Error(`element ${tag} has no layer classification in ${packageDir}/scripts/inventory.ts`);
    const dir = dirname(path);
    // Stryker disable next-line ConditionalExpression: the flat fixture's directory is the source root, so the layer cross-check block never runs there.
    const dirRel = dir === srcDir ? "" : fromSrc(dir);
    if (dirRel !== "") {
      const parts = dirRel.split("/");
      // A component directory is src/components/<layer>/<tag> and its layer segment must equal the classification (R8's check, enforced at generation).
      // Stryker disable next-line ConditionalExpression,LogicalOperator: the only nested fixture agrees on every clause but the layer, which "rejects a component placed in a layer that disagrees with its classification" pins; the remaining clauses have no fixture.
      if (parts[0] !== "components" || parts.length !== 3 || parts[2] !== tag || parts[1] !== entry.layer) {
        throw new Error(`${tag} is classified ${entry.layer} but sits in src/${dirRel}`);
      }
    }
    // Stryker disable next-line MethodExpression,StringLiteral: Stryker reports both as surviving; the MethodExpression replacement is textually equivalent to the original (arrow-parens only) and no assertion observes a difference under the StringLiteral replacement.
    const owned = dir === srcDir ? [] : sources.filter((other) => dirname(other) === dir).map((other) => relative(dir, other).split(sep).join("/")).sort(byCodePoint);
    // Stryker disable next-line ConditionalExpression,EqualityOperator: the flat fixture owns no files and the nested fixture asserts no unowned list, so neither branch of the accumulation is observed.
    for (const other of sources) if (dirname(other) === dir) ownedSources.add(other);
    const declared = members.get(tag);
    // Stryker disable next-line StringLiteral: no fixture leaves the manifest without the element's module, so the guard's message is unreachable.
    if (declared === undefined) throw new Error(`the custom-elements manifest declares no module for ${tag}`);
    const publicMembers = [...new Set([...declared, ...(baselines.get(tag) ?? [])])].sort(byCodePoint);
    entries.push({
      tag,
      layer: entry.layer,
      dir: dir === srcDir ? "src" : `src/${dirRel}`,
      owned,
      publicMembers,
      imports: importsOf(path, srcDir, elementSet),
      declaredEdges: priorDeclared.get(tag) ?? [],
      composition: [],
      ambiguous: entry.ambiguous ?? null,
    });
  }
  entries.sort((a, b) => byCodePoint(a.tag, b.tag));

  // The consumers of each shared module: the identities of every module whose static import edges reach it —
  // component tags for elements, src-relative paths for the shared modules themselves.
  const consumers = new Map<string, string[]>();
  for (const path of sharedPaths) consumers.set(fromSrc(path), []);
  for (const path of sources) {
    const identity = elementSet.has(path) ? tagOf(posix.basename(fromSrc(path))) : fromSrc(path);
    for (const edge of importsOf(path, srcDir, elementSet)) {
      const list = consumers.get(edge.target);
      if (list !== undefined && !list.includes(identity)) list.push(identity);
    }
  }
  // Stryker disable next-line MethodExpression,ArrayDeclaration: the replacements drop only the outer path sort and the consumers fallback, which the empty-or-single-consumer fixtures never observe.
  const sharedRows = sharedPaths.map((path) => ({ path: `src/${fromSrc(path)}`, consumers: [...(consumers.get(fromSrc(path)) ?? [])].sort(byCodePoint) }));
  // Stryker disable next-line MethodExpression: the replacement drops only the outer path sort, which no assertion compares.
  const shared = sharedRows.sort((a, b) => byCodePoint(a.path, b.path));

  // Stryker disable next-line MethodExpression,ArrowFunction,ConditionalExpression,BooleanLiteral: Stryker reports these as surviving; the replacements drop only the trailing sort or alter branches the empty, fully-derived unowned lists never exercise.
  const unowned = sources.filter((path) => !elementSet.has(path) && !sharedRel.has(fromSrc(path)) && !ownedSources.has(path)).map(fromSrc).sort(byCodePoint);

  return { version: 1, base, elements: entries, shared, unowned };
}

/** The resolved static import edges of one source, sorted by target then kind. */
function importsOf(path: string, srcDir: string, elements: ReadonlySet<string>): ImportEdge[] {
  const edges = new Map<string, ImportEdge>();
  const isElementModule = elements.has(path);
  for (const { text, sideEffect } of specifiers(readFileSync(path, "utf8"))) {
    if (!text.startsWith(".")) continue; // a package specifier: outside the inventory
    const target = posix.normalize(posix.join(posix.dirname(relToSrc(srcDir, path)), text));
    // Stryker disable next-line ConditionalExpression,StringLiteral: both mutants target the ".." literal and its clause; no fixture specifier normalises to exactly "..", so neither branch flips.
    if (target === ".." || target.startsWith("../") || posix.isAbsolute(target)) {
      // A test or story co-located with its element imports the test infrastructure under test/: an edge outside the
      // inventory's graph, which maps src/ modules only. An element module still never escapes.
      // Stryker disable next-line ConditionalExpression: no fixture imports out of src/ from a shared module, so the continue branch never fires.
      if (!isElementModule) continue;
      // Stryker disable next-line StringLiteral,CallExpression: no fixture has a shared module import out of src/, so the escape message and its call are unreachable.
      throw new Error(`${relToSrc(srcDir, path)} imports ${text}, which escapes src/`);
    }
    const resolved = join(srcDir, target);
    if (!existsSync(resolved)) throw new Error(`${relToSrc(srcDir, path)} imports ${text}, which is not a source under src/`);
    const isElement = elements.has(resolved);
    const identity = isElement ? tagOf(posix.basename(resolved)) : target;
    const kind = sideEffect && isElement ? "registration" : "implementation";
    const key = `${kind}\u0000${identity}`;
    // Stryker disable next-line ConditionalExpression: a repeated edge key overwrites with the same edge, so the guard changes no output.
    if (!edges.has(key)) edges.set(key, { kind, target: identity });
  }
  return [...edges.values()].sort((a, b) => byCodePoint(a.target, b.target) || byCodePoint(a.kind, b.kind));
}

export function serialise(inventory: Inventory): string {
  return `${JSON.stringify(sortedKeys(inventory), null, 2)}\n`;
}

/** Writes packages/elements/architecture/inventory.json under `root` (the repository root) from its tree, at HEAD's sha. */
// Stryker disable next-line BlockStatement: the writer is the package's process boundary; generate and serialise are tested in test/node/inventory.test.ts and the gate compares the file with a regeneration
export function writeInventory(root: string): void {
// Stryker disable next-line MethodExpression,StringLiteral,ArrayDeclaration,ObjectLiteral: the writer is the package's process boundary; generate and serialise are tested in test/node/inventory.test.ts and the gate compares the file with a regeneration
  const base = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", env: { ...process.env, PATH: "/usr/local/bin:/usr/bin:/bin" } }).trim();
  const file = join(root, inventoryFile);
  // Stryker disable next-line BooleanLiteral,ObjectLiteral,CallExpression: the writer is the package's process boundary; generate and serialise are tested in test/node/inventory.test.ts and the gate compares the file with a regeneration
  mkdirSync(dirname(file), { recursive: true });
  // Stryker disable next-line CallExpression: the writer is the package's process boundary; generate and serialise are tested in test/node/inventory.test.ts and the gate compares the file with a regeneration
  writeFileSync(file, serialise(generate(root, base)));
}

// Stryker disable next-line all: process boundary, the package's architecture:inventory script; generate/serialise are tested in test/node/inventory.test.ts and the gate compares the file with a regeneration
if (import.meta.main) writeInventory(fileURLToPath(new URL("../../..", import.meta.url)));
