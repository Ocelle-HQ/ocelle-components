// The architecture gate scaffold (076-ands-m01-component-architecture T006; contracts/architecture-gate.md):
// rules R1–R8 checked against `packages/elements/architecture/inventory.json` and the frozen declaration-surface
// baseline `packages/elements/architecture/public-api-baseline.json`, under the 0/1/2 exit contract. Unregistered
// in gates/gates.json until Phase 4: the gate is red on the unmigrated tree by design (T006 makes the T003 red
// suite green against its synthetic fixture, which is a tree the gate can pass).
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

const gate = "architecture";
const inventoryPath = "packages/elements/architecture/inventory.json";
const baselinePath = "packages/elements/architecture/public-api-baseline.json";
const srcRoot = "packages/elements/src";
/** Layer names in dependency order: atoms never import a higher layer (R3). */
const layers = ["atoms", "molecules", "organisms", "templates"] as const;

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

interface BaselineModule {
  readonly module?: string;
  readonly members?: readonly string[];
}

/** A resolved relative import: the importer file and its target, both repo-relative slash paths. */
interface ScanEdge {
  readonly from: string;
  readonly target: string;
}

/** A cross-component edge under analysis: importer file, source tag and target tag. */
interface ComponentEdge {
  readonly from: string;
  readonly srcTag: string;
  readonly targetTag: string;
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
  const visit = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) visit(path);
      else out.push(path);
    }
  };
  visit(dir);
  return out.sort();
}

/** The relative specifiers of every static import, re-export and side-effect import in a source file. */
function specifiers(text: string): readonly string[] {
  const pattern = /(?:\bimport|\bexport)\s*(?:type\s*)?(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)?\s*(?:from\s*)?["']([^"']+)["']/g;
  const out: string[] = [];
  for (const match of text.matchAll(pattern)) {
    const spec = match[1];
    if (spec?.startsWith(".")) out.push(spec);
  }
  return out;
}

/** The export member names of a barrel file: named re-exports plus local `export const/…/class` declarations. */
function barrelExports(text: string): readonly string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of (match[1] ?? "").split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop()?.trim();
      if (name !== undefined && name !== "") names.add(name);
    }
  }
  for (const match of text.matchAll(/export\s+(?:declare\s+)?(?:const|let|var|function|class|interface|type|enum)\s+(\w+)/g)) {
    const name = match[1];
    if (name !== undefined) names.add(name);
  }
  return [...names].sort();
}

/** `ocelle-atom-a` → `OcelleAtomA`: the CEM-declared class name an element's tag derives. */
function cemClass(tag: string): string {
  return tag.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join("");
}

/** The class name of every element in a tree's component directories, used by R8's completeness check. */
function componentDirs(srcDir: string): readonly { readonly layer: string; readonly tag: string }[] {
  const componentsDir = join(srcDir, "components");
  if (!existsSync(componentsDir)) return [];
  const out: { readonly layer: string; readonly tag: string }[] = [];
  for (const layer of layers) {
    const layerDir = join(componentsDir, layer);
    if (!existsSync(layerDir)) continue;
    for (const entry of readdirSync(layerDir, { withFileTypes: true })) {
      if (entry.isDirectory()) out.push({ layer, tag: entry.name });
    }
  }
  return out.sort((a, b) => (a.tag === b.tag ? 0 : a.tag < b.tag ? -1 : 1));
}

/**
 * The specifier with its leading `./`/`../` segments stripped, read against the component/shared layout
 * (`components/<layer>/<tag>/…`, `shared/…`, or a bare `<layer>/<tag>/…` tail), or
 * undefined when it names neither (element-internal and root-level modules are not architecture edges).
 */
function classifySpecifier(spec: string): string | undefined {
  const tail = spec.replace(/^(?:\.\.?\/)+/, "");
  if (tail.startsWith("components/") || tail.startsWith("shared/")) return tail;
  const head = tail.split("/")[0];
  if (head !== undefined && (layers as readonly string[]).includes(head)) return `components/${tail}`;
  return undefined;
}

/** The sorted `kind:target` records of the architecture edges a set of files makes outside their own directory. */
function scanImports(files: readonly string[], ownDir: string): readonly string[] {
  const out = new Set<string>();
  const own = ownDir.startsWith("src/") ? ownDir.slice("src/".length) : ownDir;
  for (const file of files) {
    for (const spec of specifiers(readFileSync(file, "utf8"))) {
      const target = classifySpecifier(spec);
      if (target === undefined) continue;
      if (own !== "" && (target === own || target.startsWith(`${own}/`))) continue;
      out.add(`implementation:${target}`);
    }
  }
  return [...out].sort();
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
  const tags = new Set(records.map((record) => record.tag).filter((tag): tag is string => tag !== undefined));

  // Every source file's architecture edges, targets classified against the component/shared layout.
  const sourceFiles = walkFiles(srcDir);
  const rel = (file: string): string => relative(root, file).split("\\").join("/");
  const repoRel = (srcRelative: string): string => `${srcRoot}/${srcRelative}`;
  const importsOf = new Map<string, readonly ScanEdge[]>();
  for (const file of sourceFiles) {
    const edges: ScanEdge[] = [];
    for (const spec of specifiers(readFileSync(file, "utf8"))) {
      const target = classifySpecifier(spec);
      if (target === undefined) continue;
      edges.push({ from: rel(file), target });
    }
    importsOf.set(file, edges);
  }
  /** The component an src-relative target resolves into: its layer, tag and whether the target is the barrel. */
  const componentOf = (target: string): { readonly layer: string; readonly tag: string; readonly barrel: boolean } | undefined => {
    const parts = target.split("/");
    const layer = parts[1];
    const tag = parts[2];
    if (parts[0] !== "components" || parts.length < 3 || layer === undefined || tag === undefined) return undefined;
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
      if (entry.isDirectory()) continue;
      const name = entry.name;
      const record = records.find((candidate) => {
        const tag = candidate.tag;
        return tag !== undefined && name.startsWith(`${tag}.`);
      });
      const dir = record?.dir;
      if (dir === undefined) continue;
      finding(repoRel(`components/${name}`), "placement", `${name} belongs in packages/elements/${dir}/`);
    }
  }

  // R2 private-import: an import resolving into another component's directory that is not that
  // component's barrel `index.ts`.
  for (const record of records) {
    const tag = record.tag;
    const dir = record.dir;
    if (tag === undefined || dir === undefined) continue;
    const ownFiles = walkFiles(join(root, "packages/elements", dir));
    for (const file of ownFiles) {
      for (const edge of importsOf.get(file) ?? []) {
        const target = componentOf(edge.target);
        if (target === undefined || target.tag === tag || target.barrel) continue;
        finding(
          edge.from,
          "private-import",
          `${tag} imports ${target.tag}'s private module ${repoRel(edge.target)}`,
        );
      }
    }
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
    const dir = record.dir;
    if (tag === undefined || dir === undefined) continue;
    for (const file of walkFiles(join(root, "packages/elements", dir))) {
      for (const edge of importsOf.get(file) ?? []) {
        const target = componentOf(edge.target);
        if (target === undefined || target.tag === tag) continue;
        const key = `${edge.from}→${target.tag}`;
        if (seenEdges.has(key)) continue;
        seenEdges.add(key);
        componentEdges.push({ from: edge.from, srcTag: tag, targetTag: target.tag });
      }
    }
  }

  // R3 layer-direction: an implementation/registration edge flowing upward. Upward edges are reported here
  // and excluded from R4's cycle graph: the illegal edge is already named, and the cycle check runs on the
  // legal (downward or same-layer) structure (the R3 test's atom↔molecule pair must fire R3 alone).
  const upward = new Set<string>();
  for (const edge of componentEdges) {
    const from = layerIndex(edge.srcTag);
    const to = layerIndex(edge.targetTag);
    const srcLayer = layerOf.get(edge.srcTag);
    const targetLayer = layerOf.get(edge.targetTag);
    if (from === undefined || to === undefined || srcLayer === undefined || targetLayer === undefined || to <= from) continue;
    upward.add(`${edge.srcTag}→${edge.targetTag}`);
    finding(edge.from, "layer-direction", `${edge.srcTag} (${srcLayer}) imports ${edge.targetTag} (${targetLayer}), which flows upward`);
  }

  // R4 cycle: directed cycles among components and shared modules over the legal edges.
  const graph = new Map<string, string[]>();
  const addGraphEdge = (from: string, to: string): void => {
    const list = graph.get(from) ?? [];
    if (!list.includes(to)) list.push(to);
    graph.set(from, list);
  };
  for (const edge of componentEdges) {
    if (upward.has(`${edge.srcTag}→${edge.targetTag}`)) continue;
    addGraphEdge(edge.srcTag, edge.targetTag);
  }
  const sharedFiles = existsSync(join(srcDir, "shared")) ? walkFiles(join(srcDir, "shared")) : [];
  const sharedRel = new Map(sharedFiles.map((file) => [file, relative(srcDir, file).split("\\").join("/")]));
  for (const [file, edges] of importsOf) {
    const srcRel = relative(srcDir, file).split("\\").join("/");
    if (!srcRel.startsWith("shared/")) continue;
    for (const edge of edges) {
      const target = componentOf(edge.target);
      if (target === undefined) continue;
      addGraphEdge(srcRel, target.tag);
    }
  }
  // Component → shared edges and shared → component edges join the graph; shared → component edges are also
  // R6 findings, but a cycle through them is reported once by each rule that owns its half.
  for (const record of records) {
    const tag = record.tag;
    const dir = record.dir;
    if (tag === undefined || dir === undefined) continue;
    for (const file of walkFiles(join(root, "packages/elements", dir))) {
      for (const edge of importsOf.get(file) ?? []) {
        if (edge.target.startsWith("shared/")) addGraphEdge(tag, edge.target);
      }
    }
  }
  const nodes = [...new Set([...records.map((record) => record.tag).filter((tag): tag is string => tag !== undefined), ...sharedRel.values()])].sort();
  const color = new Map<string, number>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const visit = (node: string): void => {
    color.set(node, 1);
    stack.push(node);
    for (const next of [...(graph.get(node) ?? [])].sort()) {
      const state = color.get(next) ?? 0;
      if (state === 1) {
        cycles.push([...stack.slice(stack.indexOf(next)), next]);
      } else if (state === 0) {
        visit(next);
      }
    }
    stack.pop();
    color.set(node, 2);
  };
  for (const node of nodes) {
    if ((color.get(node) ?? 0) === 0) visit(node);
  }
  const seenCycles = new Set<string>();
  for (const cycle of cycles) {
    const signature = [...new Set(cycle)].sort().join("|");
    if (seenCycles.has(signature)) continue;
    seenCycles.add(signature);
    const first = cycle[0];
    if (first === undefined) continue;
    const firstRecord = records.find((record) => record.tag === first);
    const location = firstRecord?.dir !== undefined ? `packages/elements/${firstRecord.dir}/${first}.ts` : repoRel(first);
    finding(location, "cycle", `cycle ${cycle.join(" -> ")}`);
  }

  // R5 undeclared-edge: every cross-component edge needs a declared edge (kind + justification) naming it.
  const declaredFor = new Map<string, ComponentEdge[]>();
  for (const edge of componentEdges) {
    const list = declaredFor.get(`${edge.srcTag}→${edge.targetTag}`) ?? [];
    list.push(edge);
    declaredFor.set(`${edge.srcTag}→${edge.targetTag}`, list);
  }
  for (const [, edges] of [...declaredFor].sort(([a], [b]) => (a === b ? 0 : a < b ? -1 : 1))) {
    const first = edges[0];
    if (first === undefined) continue;
    const targetTag = first.targetTag;
    const record = records.find((candidate) => candidate.tag === first.srcTag);
    const declared = (record?.declaredEdges ?? []).some(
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

  // R7 barrel: each barrel's export set equals the CEM class plus the frozen baseline's public members.
  for (const record of records) {
    const tag = record.tag;
    const dir = record.dir;
    if (tag === undefined || dir === undefined) continue;
    const indexFile = join(root, "packages/elements", dir, "index.ts");
    if (!existsSync(indexFile)) continue;
    const expected = new Set<string>([cemClass(tag)]);
    for (const module of baselineModules) {
      const modulePath = asString(module.module);
      if (!modulePath?.startsWith(`${dir}/`)) continue;
      for (const member of asStringArray(module.members) ?? []) expected.add(member);
    }
    const actual = new Set(barrelExports(readFileSync(indexFile, "utf8")));
    const differing = [...new Set([...expected, ...actual])].filter((name) => !expected.has(name) || !actual.has(name)).sort();
    if (differing.length > 0) {
      finding(`packages/elements/${dir}/index.ts`, "barrel", `export set differs from the CEM class plus the baseline members: ${differing.join(", ")}`);
    }
  }

  // R8 inventory: completeness and consistency of the inventory against the tree and a fresh source scan.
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
    if (dir === undefined || layer === undefined) {
      inventoryFinding(`stale record for ${tag}: the record has no dir or layer`);
      continue;
    }
    const dirParts = dir.split("/");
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
    const ownFiles = walkFiles(join(root, "packages/elements", dir));
    const scanned = (record.imports ?? [])
      .map((importRecord) => `${asString(importRecord.kind) ?? ""}:${asString(importRecord.target) ?? ""}`)
      .sort();
    const fresh = scanImports(ownFiles, dir);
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
    const fresh = [...tags].filter((tag) => {
      const record = records.find((candidate) => candidate.tag === tag);
      return (scanImports(record?.dir !== undefined ? walkFiles(join(root, "packages/elements", record.dir ?? "")) : [], record?.dir ?? "")).includes(`implementation:${path.startsWith("src/") ? path.slice("src/".length) : path}`);
    }).sort();
    if (JSON.stringify([...consumers].sort()) !== JSON.stringify(fresh)) {
      inventoryFinding(`stale record: shared ${path} consumers disagree with the source scan`);
    }
  }

  const result: GateResult = findings.length === 0
    ? { exit: 0, summary: `${gate}: ${plural(records.length, "element")} checked, no finding` }
    : { exit: 1, findings, summary: `${gate}: ${plural(findings.length, "finding")}` };
  return emit(result, io.out, io.err);
}

if (import.meta.main) await main(run);