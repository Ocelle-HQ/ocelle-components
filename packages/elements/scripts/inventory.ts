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
    if (entry.isDirectory()) found.push(...walk(path));
    else if (entry.name.endsWith(".ts")) found.push(path);
  }
  return found.sort(byCodePoint);
}

/** The element tag of an element source's file name. */
function tagOf(path: string): string {
  return path.replace(/\.ts$/, "");
}

/** The source's path relative to `src/`, posix. */
function relToSrc(srcDir: string, path: string): string {
  return relative(srcDir, path).split(sep).join("/");
}

/** The public member names the CEM declares for each element tag: its module's `js` exports (a `custom-element-definition` export names the tag, not a member). */
function publicMemberNames(root: string): Map<string, readonly string[]> {
  const manifestPath = join(root, packageDir, "custom-elements.json");
  if (!existsSync(manifestPath)) throw new Error(`the custom-elements manifest ${packageDir}/custom-elements.json is missing`);
  const raw: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
  const modules = Array.isArray(raw) ? [] : isObject(raw) && Array.isArray(raw["modules"]) ? (raw["modules"] as unknown[]) : [];
  const names = new Map<string, readonly string[]>();
  for (const module of modules) {
    if (!isObject(module) || typeof module["path"] !== "string" || !Array.isArray(module["exports"])) continue;
    const shipped = module["path"] as string;
    const match = /^dist\/([\w-]+)\.js$/.exec(shipped);
    if (match === null) continue;
    const members = (module["exports"] as unknown[])
      .filter((entry): entry is Record<string, unknown> => isObject(entry) && entry["kind"] === "js" && typeof entry["name"] === "string")
      .map((entry) => entry["name"] as string)
      .sort(byCodePoint);
    names.set(match[1] as string, members);
  }
  return names;
}

/** The declaration-surface baseline's public members per element tag (its class plus its public types, R-05), empty when the baseline has not been generated. */
function baselinePublicTypes(root: string): Map<string, readonly string[]> {
  const file = join(root, packageDir, "architecture", "public-api-baseline.json");
  if (!existsSync(file)) return new Map();
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  const modules = isObject(raw) && Array.isArray(raw["modules"]) ? (raw["modules"] as unknown[]) : [];
  const names = new Map<string, string[]>();
  for (const module of modules) {
    if (!isObject(module) || typeof module["module"] !== "string" || typeof module["class"] !== "string") continue;
    const rel = module["module"] as string;
    if (!elementPattern.test(posix.basename(rel))) continue;
    const types = Array.isArray(module["publicTypes"]) ? (module["publicTypes"] as unknown[]).filter((name): name is string => typeof name === "string") : [];
    names.set(tagOf(posix.basename(rel)), [module["class"] as string, ...types].sort(byCodePoint));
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
  const source = ts.createSourceFile("module.ts", text, ts.ScriptTarget.Latest, true);
  const found: Specifier[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      // A bare import (no import clause) is a side-effect import: a registration edge when its target is a component.
      found.push({ text: node.moduleSpecifier.text, sideEffect: node.importClause === undefined });
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined && ts.isStringLiteral(node.moduleSpecifier)) {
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
      if (!isObject(element)) continue;
      const tag = element.tag;
      const declared = element.declaredEdges;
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
    const dirRel = dir === srcDir ? "" : fromSrc(dir);
    if (dirRel !== "") {
      const parts = dirRel.split("/");
      // A component directory is src/components/<layer>/<tag> and its layer segment must equal the classification (R8's check, enforced at generation).
      if (parts[0] !== "components" || parts.length !== 3 || parts[2] !== tag || parts[1] !== entry.layer) {
        throw new Error(`${tag} is classified ${entry.layer} but sits in src/${dirRel}`);
      }
    }
    const owned = dir === srcDir ? [] : sources.filter((other) => dirname(other) === dir).map((other) => relative(dir, other).split(sep).join("/")).sort(byCodePoint);
    for (const other of sources) if (dirname(other) === dir) ownedSources.add(other);
    const declared = members.get(tag);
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
  const shared = sharedPaths
    .map((path) => ({ path: `src/${fromSrc(path)}`, consumers: [...(consumers.get(fromSrc(path)) ?? [])].sort(byCodePoint) }))
    .sort((a, b) => byCodePoint(a.path, b.path));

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
    if (target === ".." || target.startsWith("../") || posix.isAbsolute(target)) {
      // A test or story co-located with its element imports the test infrastructure under test/: an edge outside the
      // inventory's graph, which maps src/ modules only. An element module still never escapes.
      if (!isElementModule) continue;
      throw new Error(`${relToSrc(srcDir, path)} imports ${text}, which escapes src/`);
    }
    const resolved = join(srcDir, target);
    if (!existsSync(resolved)) throw new Error(`${relToSrc(srcDir, path)} imports ${text}, which is not a source under src/`);
    const isElement = elements.has(resolved);
    const identity = isElement ? tagOf(posix.basename(resolved)) : target;
    const kind = sideEffect && isElement ? "registration" : "implementation";
    const key = `${kind}\u0000${identity}`;
    if (!edges.has(key)) edges.set(key, { kind, target: identity });
  }
  return [...edges.values()].sort((a, b) => byCodePoint(a.target, b.target) || byCodePoint(a.kind, b.kind));
}

export function serialise(inventory: Inventory): string {
  return `${JSON.stringify(sortedKeys(inventory), null, 2)}\n`;
}

/** Writes packages/elements/architecture/inventory.json under `root` (the repository root) from its tree, at HEAD's sha. */
export function writeInventory(root: string): void {
  const base = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const file = join(root, inventoryFile);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, serialise(generate(root, base)));
}

// Stryker disable next-line all: process boundary, the package's architecture:inventory script; generate/serialise are tested in test/node/inventory.test.ts and the gate compares the file with a regeneration
if (import.meta.main) writeInventory(fileURLToPath(new URL("../../..", import.meta.url)));
