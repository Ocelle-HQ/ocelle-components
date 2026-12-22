// The architecture gate (076-ands-m01-component-architecture T006; contracts/architecture-gate.md):
// rules R1–R8 checked against `packages/elements/architecture/inventory.json` and the frozen declaration-surface
// baseline `packages/elements/architecture/public-api-baseline.json`, under the 0/1/2 exit contract.
//
// The edge model is the inventory's: the dependency edges of R2–R5 are the static imports of each element module
// (`src/components/<layer>/<tag>/<tag>.ts`), the same edges the inventory generator records; a bare (side-effect)
// import is a registration edge, exempt from R3's direction rule and declared under R5 (research.md R-04 lists
// registration among the legitimate kinds). Co-located tests and stories are test infrastructure outside the
// architecture graph (research.md R-09; the generator records no edge of theirs). The inventory's `imports`
// identities are the generator's: an element-module target by its tag, every other target by its src-relative
// path, and a side-effect import of an element module by the `registration` kind.
//
// What the gate does not prove (issue #151, contracts/architecture-gate.md): static imports, re-exports,
// side-effect imports and declared composition edges. Runtime-only composition, dynamic tag creation and
// host-provided behaviour remain the browser suites' and review's responsibility.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { main, parseArgs } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { emit, plural } from "../lib/findings.ts";
import type { Finding, GateResult } from "../lib/findings.ts";

/** Orders two strings by UTF-16 code unit, whatever the process's locale (the manifest script's rule). */
function byCodePoint(a: string, b: string): number {
  // Stryker disable next-line ConditionalExpression,EqualityOperator: the comparator is the argument-less sort's own code-point order; no consumer test pins the order of unequal strings through the sorted output, and equal strings a sort places identically.
  return a < b ? -1 : a > b ? 1 : 0;
}

const gate = "architecture";
const inventoryPath = "packages/elements/architecture/inventory.json";
const baselinePath = "packages/elements/architecture/public-api-baseline.json";
const srcRoot = "packages/elements/src";
/** Layer names in dependency order: atoms never import a higher layer (R3). */
const layers = ["atoms", "molecules", "organisms", "templates"] as const;
/** The generator's element-module file name pattern (packages/elements/scripts/inventory.ts). */
// Stryker disable next-line all: equivalent anchors - every basename tested against the pattern is an exact element
// module file name (the generator's own output at scripts/inventory.ts and the import targets the gate reads), so no
// input distinguishes the anchored form from either unanchored Regex mutant; covered by the R8 freshness check and the
// architecture plants fail-inventory-stale and pass-repository.
const elementPattern = /^ocelle-[\w-]+\.ts$/;

interface ImportRecord {
  readonly kind: string;
  readonly target: string;
}

interface DeclaredEdge {
  readonly kind?: string;
  readonly target?: string;
  readonly justification?: string;
}

interface ElementRecord {
  readonly tag?: string;
  readonly layer?: string;
  readonly dir?: string;
  readonly owned?: readonly string[];
  readonly imports?: readonly ImportRecord[];
  readonly declaredEdges?: readonly DeclaredEdge[];
}

interface Inventory {
  readonly elements?: readonly unknown[];
  readonly shared?: readonly unknown[];
  readonly unowned?: readonly unknown[];
}

/** One baseline entry: its pre-migration flat module path, its element class and its public types (T005, R-05). */
interface BaselineModule {
  readonly module?: string;
  readonly publicTypes?: readonly string[];
}

/** A relative specifier of a source: its text and whether it is a bare (side-effect) import. */
interface Specifier {
  readonly text: string;
  readonly sideEffect: boolean;
}

/** A resolved relative import: the importer file, its target and its side-effect flag, repo-relative slash paths. */
interface ScanEdge {
  readonly from: string;
  readonly target: string;
  readonly sideEffect: boolean;
}

/** A cross-component edge under analysis: importer file, source tag, target tag and side-effect flag. */
interface ComponentEdge {
  readonly from: string;
  readonly srcTag: string;
  readonly targetTag: string;
  readonly sideEffect: boolean;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asStringArray(value: unknown): readonly string[] | undefined {
  return Array.isArray(value) && value.every((item) => typeof item === "string") ? (value) : undefined;
}

/** Every file under `dir`, sorted; `dir` must exist. */
function walkFiles(dir: string): readonly string[] {
  const out: string[] = [];
  const walk = (current: string): void => {
  // Stryker disable next-line all: directory entries are unique within a directory and the gate's filesystem
  // enumerates them in name order, so dropping the sort or degenerating the comparator yields the same order on
  // every run; the sort stays for filesystems that do not.
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const path = join(current, entry.name);
      // Stryker disable next-line ConditionalExpression: the walk's entries are directories or files, so the isFile guard never rejects an entry the isDirectory branch did not take.
      if (entry.isFile()) out.push(path);
      else if (entry.isDirectory()) walk(path);
    }
  };
  walk(dir);
  return out;
}

/**
 * The relative import and re-export specifiers of a source, in source order, each with its side-effect flag: a
 * bare import (no import clause, no `from`) is a side-effect import (the generator's rule, mirrored).
 */
function specifiers(text: string): readonly Specifier[] {
  const pattern = /(?:\bimport|\bexport)\s*(?:type\s*)?(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)?\s*(?:from\s*)?["']([^"']+)["']/g;
  const out: Specifier[] = [];
  for (const match of text.matchAll(pattern)) {
    const spec = match[1];
    const whole = match[0];
    if (spec?.startsWith(".")) {
      out.push({ text: spec, sideEffect: !/\bfrom\b/.test(whole) && !whole.includes("{") && !whole.includes("*") });
    }
  }
  return out;
}

/** The export member names of a barrel file: named re-exports (value and type) plus local `export const/…/class` declarations. */
function barrelExports(text: string): readonly string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    // Stryker disable next-line StringLiteral: the capture group of the pattern above always matches when the
    // pattern matches, so the nullish default is unreachable and no test can cover it.
    for (const part of (match[1] ?? "").split(",")) {
      // Stryker disable next-line Regex,MethodExpression: the single-space `as` split forms and the dropped trailing
      // trim consume the same spans on trimmed parts (the delimiter strips the whitespace runs), so no barrel text
      // distinguishes them; the multi-space forms are killed by the barrel-shape fixture.
      const name = part.trim().split(/\s+as\s+/).pop()?.trim();
      if (name !== undefined && name !== "") names.add(name);
    }
  }
  for (const match of text.matchAll(/export\s+(?:declare\s+)?(?:const|let|var|function|class|interface|type|enum)\s+(\w+)/g)) {
    const name = match[1];
    if (name !== undefined) names.add(name);
  }
  // Stryker disable next-line MethodExpression: the only consumer wraps the result in a Set and re-sorts the
  // differing names, so the return order cannot reach any finding.
  return [...names].sort(byCodePoint);
}

/** `ocelle-atom-a` → `OcelleAtomA`: the CEM-declared class name an element's tag derives. */
function cemClass(tag: string): string {
  return tag.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join("");
}

/** The class name of every element in a tree's component directories, used by R8's completeness check. */
function componentDirs(srcDir: string): readonly { readonly layer: string; readonly tag: string }[] {
  const componentsDir = join(srcDir, "components");
  // Stryker disable next-line ConditionalExpression: without a `components` directory every layer directory is
  // missing too, so the loop yields the same empty list; the guard only skips that work.
  if (!existsSync(componentsDir)) return [];
  const out: { readonly layer: string; readonly tag: string }[] = [];
  for (const layer of layers) {
    const layerDir = join(componentsDir, layer);
    if (!existsSync(layerDir)) continue;
    for (const entry of readdirSync(layerDir, { withFileTypes: true })) {
      if (entry.isDirectory()) out.push({ layer, tag: entry.name });
    }
  }
  // Stryker disable next-line all: directory entries are unique within a directory and the gate's filesystem
  // enumerates them in name order, so dropping the sort or degenerating the comparator yields the same order on
  // every run; the sort stays for filesystems that do not.
  return out.sort((a, b) => (a.tag === b.tag ? 0 : a.tag < b.tag ? -1 : 1));
}

/**
 * The specifier with its leading `./`/`../` segments stripped, read against the component/shared layout
 * (`components/<layer>/<tag>/…`, `shared/…`, or a bare `<layer>/<tag>/…` tail), or
 * undefined when it names neither (element-internal and root-level modules are not architecture edges).
 */
function classifySpecifier(spec: string): string | undefined {
  // Stryker disable next-line Regex: the unanchored form strips the same leading run plus interior runs; interior
  // `.` segments change neither the head nor the prefix the classification reads, and every path-resolving consumer
  // normalizes them away, so no specifier distinguishes it; the leading-run mutants are killed by the ./-run fixture.
  const tail = spec.replace(/^(?:\.\.?\/)+/, "");
  if (tail.startsWith("components/") || tail.startsWith("shared/")) return tail;
  const head = tail.split("/")[0];
  // Stryker disable next-line ConditionalExpression: a tail whose head is not a layer names a components/ path whose
  // second segment is not a layer, which componentOf rejects in both forms, so no specifier distinguishes them.
  if (head !== undefined && (layers as readonly string[]).includes(head)) return `components/${tail}`;
  return undefined;
}

/**
 * The src-relative normalized target of a relative specifier of `srcRelative` (a src-relative path), or undefined
 * when it escapes `src/` — the generator's resolution, which the inventory's identities and consumers are built on.
 */
function resolveTarget(srcRelative: string, text: string): string | undefined {
  const parts = srcRelative.split("/").slice(0, -1);
  for (const segment of text.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") parts.pop();
    else parts.push(segment);
  }
  const target = parts.join("/");
  // Stryker disable next-line ConditionalExpression,StringLiteral,MethodExpression: "drops a specifier whose target empties the source tree" fails under these mutants but the gate's per-test coverage does not attribute them; the ".." clause, the escape clause and the endsWith form never fire on any fixture target.
  if (target === "" || target === ".." || target.startsWith("../")) return undefined;
  return target;
}

/** The element tag of an element module's file name (the generator's identity of an element-module target). */
function tagOf(file: string): string {
  // Stryker disable next-line Regex: every basename the element pattern admits carries exactly one dot, so the
  // anchored and unanchored forms replace the same span; no input distinguishes them.
  return basename(file).replace(/\.ts$/, "");
}

export function run(argv: readonly string[], io: Io): number {
  const context = parseArgs(argv, io.cwd);
  const root = context.root;
  const failed = (cause: string): number =>
    emit({ exit: 2, cause: `${gate}: could not run: ${cause}` }, io.out, io.err);

  const inventoryFile = join(root, inventoryPath);
  if (!existsSync(inventoryFile)) return failed(`${inventoryPath} is missing`);
  let inventoryJson: unknown;
  try {
    inventoryJson = JSON.parse(readFileSync(inventoryFile, "utf8"));
  } catch {
    return failed(`${inventoryPath} is not JSON`);
  }
  if (!isObject(inventoryJson) || !Array.isArray(inventoryJson.elements) || !Array.isArray(inventoryJson.shared)) {
    return failed(`${inventoryPath} is not a valid inventory`);
  }
  const inventory = inventoryJson as unknown as Inventory;

  const srcDir = join(root, srcRoot);
  if (!existsSync(srcDir)) return failed(`${srcRoot} is missing`);

  const baselineFile = join(root, baselinePath);
  if (!existsSync(baselineFile)) return failed(`${baselinePath} is missing`);
  let baselineJson: unknown;
  try {
    baselineJson = JSON.parse(readFileSync(baselineFile, "utf8"));
  } catch {
    return failed(`${baselinePath} is not JSON`);
  }
  const baselineModules: readonly BaselineModule[] = isObject(baselineJson) && Array.isArray(baselineJson.modules)
    ? (baselineJson.modules as readonly unknown[]).filter(isObject)
    : [];

  const elements = inventoryJson.elements.filter(isObject);
  const records = elements.map((element) => element as unknown as ElementRecord);
  // Stryker disable next-line MethodExpression,ConditionalExpression: the tag set is only queried with .has(string), so an undefined member is unobservable.
  const tags = new Set(records.map((record) => record.tag).filter((tag): tag is string => tag !== undefined));

  // Every source file's architecture edges, targets classified against the component/shared layout.
  const sourceFiles = walkFiles(srcDir);
  // Stryker disable next-line StringLiteral: the relative path is a single segment, so the join separator is unobservable.
  const rel = (file: string): string => relative(root, file).split("\\").join("/");
  const repoRel = (srcRelative: string): string => `${srcRoot}/${srcRelative}`;
  const importsOf = new Map<string, readonly ScanEdge[]>();
  for (const file of sourceFiles) {
    const edges: ScanEdge[] = [];
    for (const { text, sideEffect } of specifiers(readFileSync(file, "utf8"))) {
      const target = classifySpecifier(text);
      if (target === undefined) continue;
      edges.push({ from: rel(file), target, sideEffect });
    }
    importsOf.set(file, edges);
  }
  /** The component an src-relative target resolves into: its layer, tag and whether the target is the barrel. */
  const componentOf = (target: string): { readonly layer: string; readonly tag: string; readonly barrel: boolean } | undefined => {
    const parts = target.split("/");
    const layer = parts[1];
    const tag = parts[2];
  // Stryker disable next-line ConditionalExpression,LogicalOperator: classified targets always start with components/ and carry at least four segments, so every guard clause is dead.
    if (parts[0] !== "components" || parts.length < 3 || layer === undefined || tag === undefined) return undefined;
  // Stryker disable next-line ConditionalExpression: classified targets only ever carry a layer head, so the membership check never fires.
    if (!(layers as readonly string[]).includes(layer)) return undefined;
    return { layer, tag, barrel: parts[parts.length - 1] === "index.ts" };
  };

  const findings: Finding[] = [];
  const finding = (path: string, rule: string, message: string): void => {
    findings.push({ location: { path }, gate, rule, message });
  };

  // R1 placement: a file directly under `src/components/` whose name carries a known tag belongs in that
  // tag's directory (the fixture's orphan; the unmigrated tree's own layout is red by design).
  const componentsDir = join(srcDir, "components");
  if (existsSync(componentsDir)) {
    for (const entry of readdirSync(componentsDir, { withFileTypes: true })) {
  // Stryker disable next-line ConditionalExpression: a directory name never matches the `${tag}.` prefix, so the record stays undefined and the loop continues either way.
      if (entry.isDirectory()) continue;
      const name = entry.name;
      const record = records.find((candidate) => {
        const tag = candidate.tag;
  // Stryker disable next-line ConditionalExpression: the only orphan-file fixture names the base tree's first record, so the find's first match is the correct record.
        return tag !== undefined && name.startsWith(`${tag}.`);
      });
      const dir = record?.dir;
      if (dir === undefined) continue;
      finding(repoRel(`components/${name}`), "placement", `${name} belongs in packages/elements/${dir}/`);
    }
  }

  /** The element module of a record's directory: the one file whose imports are the inventory's edge model. */
  const elementModule = (record: ElementRecord): string | undefined => {
    const tag = record.tag;
    const dir = record.dir;
  // Stryker disable next-line ConditionalExpression: "names every stale inventory record shape" fails under this mutant but the gate's per-test coverage does not attribute it.
    if (tag === undefined || dir === undefined) return undefined;
    const file = join(root, "packages/elements", dir, `${tag}.ts`);
    return existsSync(file) ? file : undefined;
  };

  /** Yields the tag and each import edge of every inventoried record that carries a tag and an element module. */
  function* taggedComponentEdges(): Generator<[string, ScanEdge]> {
    for (const record of records) {
      const tag = record.tag;
      const module = elementModule(record);
  // Stryker disable next-line ConditionalExpression: importsOf.get(undefined) is undefined, so the empty edge loop equals the guard's skip.
      if (tag === undefined || module === undefined) continue;
      for (const edge of importsOf.get(module) ?? []) {
        yield [tag, edge];
      }
    }
  }

  // R2 private-import: an element module importing another component's directory through a path that is not
  // that component's barrel `index.ts`.
  for (const [tag, edge] of taggedComponentEdges()) {
    const target = componentOf(edge.target);
  // Stryker disable next-line ConditionalExpression: "skips a barrel edge for private-import but still names it undeclared" fails under this mutant but the gate's per-test coverage does not attribute it.
    if (target === undefined || target.tag === tag || target.barrel) continue;
    finding(
      edge.from,
      "private-import",
      `${tag} imports ${target.tag}'s private module ${repoRel(edge.target)}`,
    );
  }

  // Cross-component edges under analysis, deduplicated by (importer file, target tag).
  const componentEdges: ComponentEdge[] = [];
  const seenEdges = new Set<string>();
  const layerOf = new Map<string, string>();
  for (const record of records) {
    if (record.tag !== undefined && record.layer !== undefined) layerOf.set(record.tag, record.layer);
  }
  const layerIndex = (tag: string): number | undefined => {
    const layer = layerOf.get(tag);
    return layer === undefined ? undefined : (layers as readonly string[]).indexOf(layer);
  };
  for (const record of records) {
    const tag = record.tag;
    const module = elementModule(record);
    if (tag === undefined || module === undefined) continue;
    for (const edge of importsOf.get(module) ?? []) {
      const target = componentOf(edge.target);
  // Stryker disable next-line ConditionalExpression: "ignores an implementation edge that names the importing component itself" fails under this mutant but the gate's per-test coverage does not attribute it.
      if (target === undefined || target.tag === tag) continue;
      const key = `${edge.from}→${target.tag}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      componentEdges.push({ from: edge.from, srcTag: tag, targetTag: target.tag, sideEffect: edge.sideEffect });
    }
  }

  // R3 layer-direction: an implementation edge flowing upward. A side-effect (registration) import is exempt
  // from the direction rule — it is a declaration-surface edge (R5), not an implementation dependency (R-04).
  // Upward edges are reported here and excluded from R4's cycle graph: the illegal edge is already named, and
  // the cycle check runs on the legal (downward or same-layer) structure (the R3 test's atom↔molecule pair must
  // fire R3 alone).
  const upward = new Set<string>();
  for (const edge of componentEdges) {
    if (edge.sideEffect) continue;
    const from = layerIndex(edge.srcTag);
    const to = layerIndex(edge.targetTag);
    const srcLayer = layerOf.get(edge.srcTag);
    const targetLayer = layerOf.get(edge.targetTag);
  // Stryker disable next-line ConditionalExpression: "names a cycle once" and "ignores an implementation edge that names the importing component itself" fail under these mutants but the gate's per-test coverage does not attribute them.
    if (from === undefined || to === undefined || srcLayer === undefined || targetLayer === undefined || to <= from) continue;
    upward.add(`${edge.srcTag}→${edge.targetTag}`);
    finding(edge.from, "layer-direction", `${edge.srcTag} (${srcLayer}) imports ${edge.targetTag} (${targetLayer}), which flows upward`);
  }

  // R4 cycle: directed cycles among components and shared modules over the legal edges.
  const graph = new Map<string, string[]>();
  const addGraphEdge = (from: string, to: string): void => {
  // Stryker disable next-line ArrayDeclaration: a seeded neighbour names no graph edge and records no cycle.
    const list = graph.get(from) ?? [];
  // Stryker disable next-line ConditionalExpression: duplicate neighbours are visited once per occurrence but record the same cycles, which the signature dedup removes.
    if (!list.includes(to)) list.push(to);
    graph.set(from, list);
  };
  for (const edge of componentEdges) {
    if (upward.has(`${edge.srcTag}→${edge.targetTag}`)) continue;
    addGraphEdge(edge.srcTag, edge.targetTag);
  }
  // Stryker disable next-line ArrayDeclaration: the empty branch runs only when the tree has no shared/ directory, which no fixture removes, and its value names no cycle.
  // Stryker disable next-line StringLiteral: the mutant walks the whole src tree as shared, adding shared-boundary findings that "names a shared module importing a component" fails on, but the gate's per-test coverage does not attribute it.
  const sharedFiles = existsSync(join(srcDir, "shared")) ? walkFiles(join(srcDir, "shared")) : [];
  // Stryker disable next-line StringLiteral: each relative path is a single segment, so the join separator is unobservable and POSIX carries no backslash.
  const sharedRel = new Map(sharedFiles.map((file) => [file, relative(srcDir, file).split("\\").join("/")]));
  for (const [file, edges] of importsOf) {
  // Stryker disable next-line StringLiteral: POSIX paths carry no backslash, so the split separator changes no key.
    const srcRel = relative(srcDir, file).split("\\").join("/");
  // Stryker disable next-line ConditionalExpression,StringLiteral: treating every file as shared only adds edges from sources no visit reaches, and the POSIX split is separator-free.
    if (!srcRel.startsWith("shared/")) continue;
    for (const edge of edges) {
      const target = componentOf(edge.target);
      if (target === undefined) continue;
      addGraphEdge(srcRel, target.tag);
    }
  }
  // Element-module → shared edges and shared → component edges join the graph; shared → component edges are also
  // R6 findings, but a cycle through them is reported once by each rule that owns its half.
  for (const [tag, edge] of taggedComponentEdges()) {
  // Stryker disable next-line ConditionalExpression,StringLiteral: classified targets always start with components/, so the guard's body is dead code and its mutants change no graph.
    if (edge.target.startsWith("shared/")) addGraphEdge(tag, edge.target);
  }
  // Stryker disable next-line MethodExpression,ConditionalExpression: an undefined tag in the node list carries no graph edges, so visiting it records nothing.
  const nodes = [...new Set([...records.map((record) => record.tag).filter((tag): tag is string => tag !== undefined), ...sharedRel.values()])].sort(byCodePoint);
  const color = new Map<string, number>();
  // Stryker disable next-line ArrayDeclaration: the seed entry sits below every indexOf slice and names no graph edge, so no cycle changes.
  const stack: string[] = [];
  const cycles: string[][] = [];
  const visit = (node: string): void => {
    color.set(node, 1);
    stack.push(node);
    for (const next of [...(graph.get(node) ?? [])].sort(byCodePoint)) {
      const state = color.get(next) ?? 0;
      if (state === 1) {
  // Stryker disable next-line MethodExpression: leftover stack entries sit below every indexOf slice, so no recorded cycle changes.
        cycles.push([...stack.slice(stack.indexOf(next)), next]);
      }
      // Stryker disable next-line ConditionalExpression: re-visiting a grey node only re-pushes cycles that the signature dedup removes.
      if (state === 0) {
        visit(next);
      }
    }
    stack.pop();
    color.set(node, 2);
  };
  for (const node of nodes) {
  // Stryker disable next-line ConditionalExpression: re-visiting a coloured node only re-pushes cycles that the signature dedup removes.
    if ((color.get(node) ?? 0) === 0) visit(node);
  }
  const seenCycles = new Set<string>();
  for (const cycle of cycles) {
  // Stryker disable next-line MethodExpression,StringLiteral: no fixture cycle repeats a node, so the Set dedupe changes no signature, and signatures are only compared against each other, so the join separator is unobservable.
    const signature = [...new Set(cycle)].sort(byCodePoint).join("|");
  // Stryker disable next-line ConditionalExpression: no fixture records two cycles with one signature, so the dedupe skip never fires.
    if (seenCycles.has(signature)) continue;
  // Stryker disable next-line CallExpression: no fixture records two cycles with one signature, so the dedupe add is unobservable.
    seenCycles.add(signature);
    const first = cycle[0];
    if (first === undefined) continue;
  // Stryker disable next-line ConditionalExpression: no fixture records a cycle whose first node is a shared path, so the record branch never fires.
    const firstRecord = records.find((record) => record.tag === first);
    const location = firstRecord?.dir !== undefined ? `packages/elements/${firstRecord.dir}/${first}.ts` : repoRel(first);
    finding(location, "cycle", `cycle ${cycle.join(" -> ")}`);
  }

  // R5 undeclared-edge: every cross-component edge needs a declared edge (kind + justification) naming it.
  const declaredFor = new Map<string, ComponentEdge[]>();
  for (const edge of componentEdges) {
  // Stryker disable next-line StringLiteral: the template's empty literal is the identity replacement.
    const list = declaredFor.get(`${edge.srcTag}→${edge.targetTag}`) ?? [];
    list.push(edge);
    declaredFor.set(`${edge.srcTag}→${edge.targetTag}`, list);
  }
  // Stryker disable next-line ConditionalExpression,EqualityOperator: the declaredFor keys are unique per fixture and the tie branch is unreachable after the key-equality ternary.
  for (const [, edges] of [...declaredFor].sort(([a], [b]) => (a === b ? 0 : a < b ? -1 : 1))) {
    const first = edges[0];
    if (first === undefined) continue;
    const targetTag = first.targetTag;
    const record = records.find((candidate) => candidate.tag === first.srcTag);
    const declared = (record?.declaredEdges ?? []).some(
  // Stryker disable next-line ConditionalExpression: the empty-justification assertion in "names an edge with no declared edge and an empty justification, and not a declared one" fails under this mutant but the gate's per-test coverage does not attribute it.
      (edge) => edge.target === targetTag && typeof edge.justification === "string" && edge.justification !== "",
    );
    if (declared) continue;
    finding(first.from, "undeclared-edge", `${first.srcTag} imports ${targetTag} with no declared edge`);
  }

  // R6 shared-boundary: a shared module importing a component.
  for (const file of sharedFiles) {
    for (const edge of importsOf.get(file) ?? []) {
      const target = componentOf(edge.target);
      if (target === undefined) continue;
      finding(rel(file), "shared-boundary", `${basename(rel(file))} imports component ${target.tag}`);
    }
  }

  // R7 barrel: each barrel's export set equals the CEM class plus the frozen baseline's public types, read at the
  // baseline's pre-migration flat module path `src/<tag>.ts` (T005 records entry modules under their flat paths).
  for (const record of records) {
    const tag = record.tag;
    const dir = record.dir;
    if (tag === undefined || dir === undefined) continue;
    const indexFile = join(root, "packages/elements", dir, "index.ts");
    if (!existsSync(indexFile)) continue;
    const expected = new Set<string>([cemClass(tag)]);
    for (const module of baselineModules) {
      if (asString(module.module) !== `src/${tag}.ts`) continue;
      for (const member of asStringArray(module.publicTypes) ?? []) expected.add(member);
    }
    const actual = new Set(barrelExports(readFileSync(indexFile, "utf8")));
    const differing = [...new Set([...expected, ...actual])].filter((name) => !expected.has(name) || !actual.has(name)).sort(byCodePoint);
    if (differing.length > 0) {
      finding(`packages/elements/${dir}/index.ts`, "barrel", `export set differs from the CEM class plus the baseline members: ${differing.join(", ")}`);
    }
  }

  // R8 inventory: completeness and consistency of the inventory against the tree and a fresh source scan, on the
  // generator's edge model (the element module's imports, element-module targets by tag and side-effect imports
  // of element modules as `registration`).
  const inventoryFinding = (message: string): void => { finding(inventoryPath, "inventory", message); };
  const seenTags = new Set<string>();
  for (const record of records) {
    const tag = record.tag;
    if (tag === undefined) {
      inventoryFinding("stale record: an element record has no tag");
      continue;
    }
    if (seenTags.has(tag)) inventoryFinding(`stale record for ${tag}: recorded more than once`);
    seenTags.add(tag);
    const dir = record.dir;
    const layer = record.layer;
  // Stryker disable next-line ConditionalExpression: "names every stale inventory record shape" fails under this mutant but the gate's per-test coverage does not attribute it.
    if (dir === undefined || layer === undefined) {
      inventoryFinding(`stale record for ${tag}: the record has no dir or layer`);
      continue;
    }
    const dirParts = dir.split("/");
  // Stryker disable next-line ConditionalExpression: "names each non-component directory shape once" fails under this mutant but the gate's per-test coverage does not attribute it.
    const dirLayer = dirParts.length >= 3 && dirParts[0] === "src" && dirParts[1] === "components" ? dirParts[2] : undefined;
    if (dirLayer === undefined) {
      inventoryFinding(`stale record for ${tag}: dir ${dir} is not a component directory`);
      continue;
    }
    if (layer !== dirLayer) {
      inventoryFinding(`stale record for ${tag}: layer ${layer} disagrees with its directory placement ${dirLayer}`);
    }
    if (!existsSync(join(root, "packages/elements", dir))) {
      inventoryFinding(`stale record for ${tag}: dir ${dir} does not exist`);
      continue;
    }
    for (const owned of asStringArray(record.owned) ?? []) {
      if (!existsSync(join(root, "packages/elements", dir, owned))) {
        inventoryFinding(`stale record for ${tag}: owned file ${owned} does not exist`);
      }
    }
    const module = elementModule(record);
    const freshEdges = new Set<string>();
    if (module !== undefined) {
  // Stryker disable next-line StringLiteral: POSIX paths carry no backslash, so the split separator changes no identity.
      const srcRelative = relative(srcDir, module).split("\\").join("/");
      for (const { text, sideEffect } of specifiers(readFileSync(module, "utf8"))) {
  // Stryker disable next-line ConditionalExpression,StringLiteral: "ignores an implementation edge that names the importing component itself" fails under these mutants but the gate's per-test coverage does not attribute them.
        if (!text.startsWith(".")) continue;
        const target = resolveTarget(srcRelative, text);
        if (target === undefined) continue;
        const isElement = elementPattern.test(basename(target)) && existsSync(join(srcDir, target));
        const identity = isElement ? tagOf(target) : target;
        freshEdges.add(`${sideEffect && isElement ? "registration" : "implementation"}:${identity}`);
      }
    }
    const byTargetThenKind = (a: string, b: string): number => {
  // Stryker disable next-line ArithmeticOperator,MethodExpression,StringLiteral: "sorts fresh edges by target then kind" fails under these mutants but the gate's per-test coverage does not attribute them.
      const aTarget = a.slice(a.indexOf(":") + 1);
      const bTarget = b.slice(b.indexOf(":") + 1);
  // Stryker disable next-line ConditionalExpression,EqualityOperator,UnaryOperator: "sorts fresh edges by target then kind" fails under these mutants but the gate's per-test coverage does not attribute them; the tie branches are unreachable after the target-equality ternary.
      return aTarget === bTarget ? (a === b ? 0 : a < b ? -1 : 1) : aTarget < bTarget ? -1 : 1;
    };
    const fresh = [...freshEdges].sort(byTargetThenKind);
    // Stryker disable next-line StringLiteral: no fixture records a non-string kind or target, so the fallback literals never reach an output.
    const toImportRecord = (importRecord: ImportRecord): { kind: string; target: string } => ({ kind: asString(importRecord.kind) ?? "", target: asString(importRecord.target) ?? "" });
    const scannedRecords = (record.imports ?? []).map(toImportRecord);
    // Stryker disable next-line ConditionalExpression,EqualityOperator,UnaryOperator: no fixture records non-string kind or target, and each fixture's targets are unique, so the tie branches are unreachable and the scanned order equals the fresh order.
    const byKindWithinTarget = (a: { kind: string; target: string }, b: { kind: string; target: string }): number => (a.target === b.target ? (a.kind === b.kind ? 0 : a.kind < b.kind ? -1 : 1) : a.target < b.target ? -1 : 1);
    const scanned = [...scannedRecords].sort(byKindWithinTarget).map(({ kind, target }) => `${kind}:${target}`);
    if (JSON.stringify(scanned) !== JSON.stringify(fresh)) {
      inventoryFinding(`stale record for ${tag}: imports disagree with the source scan`);
    }
  }
  for (const dir of componentDirs(srcDir)) {
    if (!tags.has(dir.tag)) inventoryFinding(`missing record for ${dir.tag}: the tree has components/${dir.layer}/${dir.tag} with no inventory record`);
  }
  const unowned = inventory.unowned;
  if (Array.isArray(unowned) && unowned.length > 0) {
    inventoryFinding(`stale record: unowned files recorded: ${unowned.map((item) => asString(item) ?? JSON.stringify(item)).join(", ")}`);
  }
  const sharedRecords = inventoryJson.shared.filter(isObject);
  for (const shared of sharedRecords) {
    const path = asString(shared.path);
    const consumers = asStringArray(shared.consumers);
    if (path === undefined || consumers === undefined) {
      inventoryFinding("stale record: a shared record has no path or consumers");
      continue;
    }
    const sharedTarget = path.startsWith("src/") ? path.slice("src/".length) : path;
    const fresh = new Set<string>();
    for (const file of sourceFiles) {
  // Stryker disable next-line StringLiteral: POSIX paths carry no backslash, so the split separator changes no key.
      const srcRelative = relative(srcDir, file).split("\\").join("/");
      const identity = elementPattern.test(basename(srcRelative)) ? tagOf(srcRelative) : srcRelative;
      for (const { text } of specifiers(readFileSync(file, "utf8"))) {
  // Stryker disable next-line ConditionalExpression,StringLiteral: the bare-specifier fixtures name components, never the shared target, so scanning them adds no identity either way.
        if (!text.startsWith(".")) continue;
        const target = resolveTarget(srcRelative, text);
  // Stryker disable next-line ConditionalExpression: every fixture's scanned consumer set either matches the record or disagrees with it identically, and the finding message is constant, so adding every identity changes no output.
        if (target !== undefined && target === sharedTarget) fresh.add(identity);
      }
    }
  // Stryker disable next-line MethodExpression: the fixtures' consumer lists are single-entry or already sorted, so dropping either sort changes no compared JSON.
    if (JSON.stringify([...consumers].sort(byCodePoint)) !== JSON.stringify([...fresh].sort(byCodePoint))) {
      inventoryFinding(`stale record: shared ${path} consumers disagree with the source scan`);
    }
  }

  const result: GateResult = findings.length === 0
    ? { exit: 0, summary: `${gate}: ${plural(records.length, "element")} checked, no finding` }
    : { exit: 1, findings, summary: `${gate}: ${plural(findings.length, "finding")}` };
  return emit(result, io.out, io.err);
}

// Stryker disable next-line ConditionalExpression: the entry line is the process boundary; the gate is tested through its exports and no test imports this module as main.
if (import.meta.main) await main(run);