// The component inventory generator (076 T004, contracts/component-inventory.md; research.md R-06, R-12 step 1),
// red-first per Principle VIII: every test below names the mutation it kills. The generator derives the inventory's
// facts from the tree — the element modules and their layers, the shared modules and their consumers, the resolved
// static import edges and the CEM-declared public members — sorted by code point, so an unchanged tree regenerates
// byte-identically. The layer classification is the inventory's own record (R-06: the final calls live there, not in
// a hand-maintained list outside the generator); the generator rejects an element it cannot classify and a component
// placed in a layer that disagrees with its classification.
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generate, serialise } from "../../scripts/inventory.ts";

const repo = fileURLToPath(new URL("../../../..", import.meta.url));

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A temporary repository root with `files` at their paths. */
function root(files: Readonly<Record<string, string>>): string {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-inventory-"));
  made.push(dir);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

/** An element source with the given import lines and one exported class. */
const element = (...lines: readonly string[]): string => `${lines.join("\n")}\n\nexport class E {}\n`;

/** A minimal CEM: one module per tag whose `js` exports are the given member names. */
const cem = (entries: Readonly<Record<string, readonly string[]>>): string =>
  JSON.stringify({
    schemaVersion: "1.0.0",
    modules: Object.entries(entries).map(([tag, names]) => ({
      kind: "javascript-module",
      path: `dist/${tag}.js`,
      exports: [...names.map((name) => ({ kind: "js", name })), { kind: "custom-element-definition", name: tag }],
    })),
  });

// Kill path: element discovery — a mutated element pattern, or a shared module treated as an element (or the
// reverse), changes `elements`/`shared` below; the sorted arrays pin both sets and the one-entry-per-element rule.
describe("generate(root, base) on a flat fixture tree (contracts/component-inventory.md)", () => {
  const tree = (): string =>
    root({
      "packages/elements/src/ocelle-button.ts": element('import { control } from "./control.ts";', 'import "./ocelle-icon.ts";'),
      "packages/elements/src/ocelle-icon.ts": element(),
      "packages/elements/src/control.ts": "export const control = 1;\n",
      "packages/elements/src/index.ts": element('export { E as OcelleButton } from "./ocelle-button.ts";'),
      "packages/elements/custom-elements.json": cem({ "ocelle-button": ["OcelleButton"], "ocelle-icon": ["IconName", "OcelleIcon"] }),
    });

  it("lists every element once, sorted by tag, with its layer, dir, owned files and public members", () => {
    const inventory = generate(tree(), "base");
    expect(inventory.version).toBe(1);
    expect(inventory.base).toBe("base");
    expect(inventory.elements.map((entry) => entry.tag)).toEqual(["ocelle-button", "ocelle-icon"]);
    expect(inventory.elements.at(0)).toMatchObject({
      layer: "atoms",
      dir: "src",
      owned: [],
      publicMembers: ["OcelleButton"],
      declaredEdges: [],
      composition: [],
      ambiguous: null,
    });
    expect(inventory.elements.at(1)).toMatchObject({ layer: "atoms", publicMembers: ["IconName", "OcelleIcon"] });
    expect(inventory.unowned).toEqual([]);
  });

  // Kill path: edge kinds — a side-effect import of a component recorded as `implementation` (or a named import of
  // one as `registration`), and an unsorted edge list, fail the two assertions below.
  it("records implementation and registration edges, sorted by target", () => {
    const inventory = generate(tree(), "base");
    expect(inventory.elements.at(0)?.imports).toEqual([
      { kind: "implementation", target: "control.ts" },
      { kind: "registration", target: "ocelle-icon" },
    ]);
    expect(inventory.elements.at(1)?.imports).toEqual([]);
  });

  // Kill path: consumer derivation — an empty or element-only consumers list (a shared module consumed by another
  // shared module, or by none) fails the exact list below.
  it("records shared modules with their consumers, sorted by path", () => {
    const inventory = generate(tree(), "base");
    expect(inventory.shared).toEqual([
      { path: "src/control.ts", consumers: ["ocelle-button"] },
      { path: "src/index.ts", consumers: [] },
    ]);
  });

  // Kill path: specifier handling — a package specifier ("lit") recorded as an internal edge, or a type-only import
  // dropped (the Row conflict of conflict-decisions.md is a type import), fails the single-edge assertion.
  it("ignores package specifiers and keeps type-only imports as implementation edges", () => {
    const r = root({
      "packages/elements/src/ocelle-segmented-choice.ts": element('import { LitElement } from "lit";', 'import type { Row } from "./ocelle-segment.ts";'),
      "packages/elements/src/ocelle-segment.ts": element(),
      "packages/elements/custom-elements.json": cem({ "ocelle-segmented-choice": ["OcelleSegmentedChoice"], "ocelle-segment": ["OcelleSegment"] }),
    });
    const inventory = generate(r, "base");
    expect(inventory.elements.find((entry) => entry.tag === "ocelle-segmented-choice")?.imports).toEqual([
      { kind: "implementation", target: "ocelle-segment" },
    ]);
  });

  // Kill path: the baseline merge — a generator that ignores the declaration-surface baseline's public types drops
  // them from `publicMembers` (the CEM lacks the 7 root-barrel types and the canvas module's 2, R-05).
  it("merges the declaration-surface baseline's class and public types into publicMembers", () => {
    const r = root({
      "packages/elements/src/ocelle-app-shell.ts": element(),
      "packages/elements/architecture/public-api-baseline.json": JSON.stringify({
        version: 1,
        modules: [{ module: "src/ocelle-app-shell.ts", class: "OcelleAppShell", publicTypes: ["AppShellTier"] }],
      }),
      "packages/elements/custom-elements.json": cem({ "ocelle-app-shell": ["OcelleAppShell"] }),
    });
    const inventory = generate(r, "base");
    expect(inventory.elements.at(0)?.publicMembers).toEqual(["AppShellTier", "OcelleAppShell"]);
  });

  // Kill path: the classification lookup — an unclassified element inventoried with a null layer instead of the
  // rejection fails the throw.
  it("rejects an element module the classification does not name", () => {
    const r = root({
      "packages/elements/src/ocelle-unknown.ts": element(),
      "packages/elements/custom-elements.json": cem({ "ocelle-unknown": ["E"] }),
    });
    expect(() => generate(r, "base")).toThrow(/no layer classification/);
  });

  // Kill path: reference resolution — an import of a source that is not there inventoried as a dangling edge
  // instead of the rejection fails the throw.
  it("rejects an import of a source that is not there", () => {
    const r = root({
      "packages/elements/src/ocelle-button.ts": element('import { x } from "./missing.ts";'),
      "packages/elements/custom-elements.json": cem({ "ocelle-button": ["OcelleButton"] }),
    });
    expect(() => generate(r, "base")).toThrow(/missing\.ts/);
  });

  // Kill path: the owned listing — a mutated walk that misses a file in the component directory (or lists the
  // element's own module, or a file of another component) fails the exact list below.
  it("owns the files of a nested component directory and reads its layer from the directory", () => {
    const r = root({
      "packages/elements/src/components/atoms/ocelle-button/ocelle-button.ts": element('import { control } from "../../../control.ts";'),
      "packages/elements/src/components/atoms/ocelle-button/index.ts": element('export { E as OcelleButton } from "./ocelle-button.ts";'),
      "packages/elements/src/components/atoms/ocelle-button/ocelle-button.styles.ts": "export const styles = [];\n",
      "packages/elements/src/control.ts": "export const control = 1;\n",
      "packages/elements/custom-elements.json": cem({ "ocelle-button": ["OcelleButton"] }),
    });
    const inventory = generate(r, "base");
    expect(inventory.elements.at(0)).toMatchObject({
      tag: "ocelle-button",
      layer: "atoms",
      dir: "src/components/atoms/ocelle-button",
      owned: ["index.ts", "ocelle-button.styles.ts", "ocelle-button.ts"],
      imports: [{ kind: "implementation", target: "control.ts" }],
    });
    expect(inventory.shared).toEqual([{ path: "src/control.ts", consumers: ["ocelle-button"] }]);
  });

  // Kill path: the layer cross-check — a component placed in a layer directory that disagrees with its
  // classification inventoried with the directory's layer instead of the rejection fails the throw.
  it("rejects a component placed in a layer that disagrees with its classification", () => {
    const r = root({
      "packages/elements/src/components/molecules/ocelle-button/ocelle-button.ts": element(),
      "packages/elements/custom-elements.json": cem({ "ocelle-button": ["OcelleButton"] }),
    });
    expect(() => generate(r, "base")).toThrow(/atoms/);
  });

  // Kill path: determinism — an unsorted array or an unsorted object's keys makes the two regenerations differ.
  it("regenerates byte-identically for an unchanged tree", () => {
    const r = tree();
    expect(serialise(generate(r, "base"))).toBe(serialise(generate(r, "base")));
  });

  // Kill path: key sorting — a top-level key in insertion order (elements before base) fails the prefix pin.
  it("sorts every object's keys, so the bytes are stable", () => {
    const text = serialise(generate(tree(), "base"));
    expect(text.startsWith('{\n  "base": "base",\n  "elements": [')).toBe(true);
  });
});

// Kill path: staleness — a tree change the committed inventory does not record (a moved module, a new edge, a
// changed classification) makes the regeneration differ from the committed file, which is a finding, never a
// silent pass (contracts/component-inventory.md R8).
describe("the repository's inventory (packages/elements/architecture/inventory.json)", () => {
  const committed = (): { readonly text: string; readonly json: Record<string, unknown> } => {
    const text = readFileSync(join(repo, "packages/elements/architecture/inventory.json"), "utf8");
    return { text, json: JSON.parse(text) as Record<string, unknown> };
  };

  it("regenerates byte-identically from the tree at its recorded base", () => {
    const { text, json } = committed();
    expect(serialise(generate(repo, String(json["base"])))).toBe(text);
  });

  it("records all 53 elements once each, the shared modules and the derived consumers", () => {
    const { json } = committed();
    const elements = json["elements"] as readonly Record<string, unknown>[];
    expect(elements).toHaveLength(53);
    expect(new Set(elements.map((entry) => entry["tag"]))).toHaveLength(53);
    const scroller = elements.find((entry) => entry["tag"] === "ocelle-scroller");
    expect(scroller).toMatchObject({ layer: "organisms" });
    expect(scroller?.["ambiguous"]).not.toBeNull();
    const shared = json["shared"] as readonly Record<string, unknown>[];
    expect(shared.some((entry) => entry["path"] === "src/shared/overlay.ts")).toBe(true);
    expect(shared.find((entry) => entry["path"] === "src/shared/shell-compact-sections.ts")?.["consumers"]).toEqual(["ocelle-app-shell"]);
  });
});
