// The post-emit flatten step (076 T020, contracts/component-inventory.md R-02; reviews/premigration-proof/spike.md):
// red-first per Principle VIII, every test below names the mutation it kills. After `tsc`, every element's nested
// `dist/components/<layer>/<tag>/<tag>.{js,d.ts,…}` moves to its pre-migration flat `dist/<tag>.*` and every shared
// module's `dist/shared/<name>.*` moves back to `dist/<name>.*`, with the moved files' relative specifiers rewritten
// deterministically against the same mapping; `dist/index.js` and `dist/browser/` keep their paths, and an element
// barrel named `index.*` never moves onto the root barrel. On the flat tree — every
// commit before the first source move — the step is an identity (ANDS-M01-IR-001).
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { flattenDist } from "../../scripts/flatten-dist.ts";

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A temporary package root with `files` at their paths. */
function pkg(files: Readonly<Record<string, string>>): string {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-flatten-"));
  made.push(dir);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

/** The post-migration emit shape a wave leaves behind: one atom nested, its barrel, shared modules, the root barrel and the browser bundle. */
function migrated(): Record<string, string> {
  return {
    "dist/index.js": `import "./ocelle-button.js";\nexport { OcelleButton } from "./ocelle-button.js";\n`,
    "dist/browser/ocelle-elements.js": `const bundle = true;\nexport {};\n`,
    "dist/components/atoms/ocelle-button/ocelle-button.js":
      `import { Control } from "../../../shared/control.js";\n` +
      `import { define } from "../../../shared/define.js";\n` +
      `import "./ocelle-button.styles.js";\n` +
      `export class OcelleButton {}\n` +
      `define("ocelle-button", OcelleButton);\n`,
    "dist/components/atoms/ocelle-button/ocelle-button.d.ts":
      `import { Control } from "../../../shared/control.js";\n` +
      `export declare class OcelleButton {\n    control: Control;\n}\n`,
    "dist/components/atoms/ocelle-button/ocelle-button.js.map": `{"version":3,"sources":["../../../../src/components/atoms/ocelle-button/ocelle-button.ts"]}\n`,
    "dist/components/atoms/ocelle-button/ocelle-button.styles.js": `export default "button";\n`,
    "dist/components/atoms/ocelle-button/index.js": `export { OcelleButton } from "./ocelle-button.js";\n`,
    "dist/shared/control.js": `export class Control {}\n`,
    "dist/shared/define.js": `export function define(name, ctor) {}\n`,
  };
}

// Kill path: a mutated flatten mapping — the target name (a layer prefix, a dropped extension) or the set of moved
// files — changes the `moved` list and the files' locations below; the flat-tree identity case fails on any file the
// mapping moves or rewrites that should stay put.
describe("flattenDist on a migrated emit (contracts/component-inventory.md)", () => {
  it("moves each element's nested output to its flat pre-migration path, rewriting relative specifiers", () => {
    const root = pkg(migrated());
    const result = flattenDist(root);
    expect(result.moved).toEqual([
      "components/atoms/ocelle-button/ocelle-button.d.ts",
      "components/atoms/ocelle-button/ocelle-button.js",
      "components/atoms/ocelle-button/ocelle-button.js.map",
      "components/atoms/ocelle-button/ocelle-button.styles.js",
      "shared/control.js",
      "shared/define.js",
    ]);
    expect(readFileSync(join(root, "dist/ocelle-button.js"), "utf8")).toBe(
      `import { Control } from "./control.js";\n` +
        `import { define } from "./define.js";\n` +
        `import "./ocelle-button.styles.js";\n` +
        `export class OcelleButton {}\n` +
        `define("ocelle-button", OcelleButton);\n`,
    );
    expect(readFileSync(join(root, "dist/ocelle-button.d.ts"), "utf8")).toBe(
      `import { Control } from "./control.js";\nexport declare class OcelleButton {\n    control: Control;\n}\n`,
    );
    expect(result.rewritten).toEqual(["components/atoms/ocelle-button/index.js", "ocelle-button.d.ts", "ocelle-button.js"]);
  });

  // Kill path for the dynamic-import alternative (076 T020): `import("…")` is rewritten through the move map just
  // like `from "…"`. A specifier pattern that drops the whitespace optional around the parenthesis stops matching
  // here and leaves the nested specifier in place.
  it("rewrites a dynamic import specifier against the move map", () => {
    const root = pkg({
      "dist/components/atoms/ocelle-button/ocelle-button.js":
        `const load = () => import("../../../shared/control.js");\nexport {};\n`,
      "dist/shared/control.js": `export class Control {}\n`,
    });
    const result = flattenDist(root);
    expect(result.moved).toEqual(["components/atoms/ocelle-button/ocelle-button.js", "shared/control.js"]);
    expect(result.rewritten).toEqual(["ocelle-button.js"]);
    expect(readFileSync(join(root, "dist/ocelle-button.js"), "utf8")).toBe(
      `const load = () => import("./control.js");\nexport {};\n`,
    );
  });

  it("moves shared modules to their flat names and the source map with them, content untouched", () => {
    const root = pkg(migrated());
    flattenDist(root);
    expect(readFileSync(join(root, "dist/control.js"), "utf8")).toBe(`export class Control {}\n`);
    expect(readFileSync(join(root, "dist/ocelle-button.styles.js"), "utf8")).toBe(`export default "button";\n`);
    expect(readFileSync(join(root, "dist/ocelle-button.js.map"), "utf8")).toBe(
      `{"version":3,"sources":["../../../../src/components/atoms/ocelle-button/ocelle-button.ts"]}\n`,
    );
  });

  it("keeps the root barrel, the element barrel and the browser bundle at their paths", () => {
    const root = pkg(migrated());
    flattenDist(root);
    expect(readFileSync(join(root, "dist/index.js"), "utf8")).toBe(
      `import "./ocelle-button.js";\nexport { OcelleButton } from "./ocelle-button.js";\n`,
    );
    expect(readFileSync(join(root, "dist/components/atoms/ocelle-button/index.js"), "utf8")).toBe(
      `export { OcelleButton } from "../../../ocelle-button.js";\n`,
    );
    expect(readFileSync(join(root, "dist/browser/ocelle-elements.js"), "utf8")).toBe(`const bundle = true;\nexport {};\n`);
  });

  it("empties the nested trees it moved out of", () => {
    const root = pkg(migrated());
    flattenDist(root);
    expect(existsSync(join(root, "dist/shared"))).toBe(false);
    expect(existsSync(join(root, "dist/components/atoms/ocelle-button/ocelle-button.js"))).toBe(false);
  });

  // Kill path for prune's recursion (076 T020): a barrel-less element leaves its nested directory empty once the
  // move empties it. A prune that does not recurse into subdirectories, or does not test entries as directories,
  // leaves the empty `components/…` tree behind; the whole nested tree must disappear here.
  it("removes a barrel-less element's emptied nested directory — prune recurses into subdirectories", () => {
    const root = pkg({
      "dist/components/atoms/ocelle-badge/ocelle-badge.js": `import "../../../shared/control.js";\nexport class OcelleBadge {}\n`,
      "dist/components/atoms/ocelle-badge/ocelle-badge.d.ts": `export declare class OcelleBadge {}\n`,
      "dist/shared/control.js": `export class Control {}\n`,
    });
    const result = flattenDist(root);
    expect(result.moved).toEqual([
      "components/atoms/ocelle-badge/ocelle-badge.d.ts",
      "components/atoms/ocelle-badge/ocelle-badge.js",
      "shared/control.js",
    ]);
    expect(existsSync(join(root, "dist/components"))).toBe(false);
    expect(existsSync(join(root, "dist/shared"))).toBe(false);
  });

  it("is idempotent — a second pass moves nothing and rewrites nothing", () => {
    const root = pkg(migrated());
    flattenDist(root);
    const second = flattenDist(root);
    expect(second.moved).toEqual([]);
    expect(second.rewritten).toEqual([]);
  });
});

// Kill path: the identity claim itself — on the flat tree the step must touch nothing; a mapping or rewrite that
// moves, renames or rewrites a flat file fails the byte-comparison below.
describe("flattenDist on the flat tree (identity, ANDS-M01-IR-001)", () => {
  it("moves and rewrites nothing, leaving every file byte-identical", () => {
    const files = {
      "dist/index.js": `export { OcelleButton } from "./ocelle-button.js";\n`,
      "dist/ocelle-button.js": `import { Control } from "./control.js";\nexport class OcelleButton {}\n`,
      "dist/ocelle-button.d.ts": `export declare class OcelleButton {}\n`,
      "dist/control.js": `export class Control {}\n`,
      "dist/browser/ocelle-elements.js": `const bundle = true;\n`,
    };
    const root = pkg(files);
    const result = flattenDist(root);
    expect(result.moved).toEqual([]);
    expect(result.rewritten).toEqual([]);
    for (const [path, text] of Object.entries(files)) {
      expect(readFileSync(join(root, path), "utf8")).toBe(text);
    }
  });
});

// Kill path: the guards of the emitted-file walk, one mutation per test. The walk reads `dist` only when it
// exists and never enters `dist/browser/`; it pushes only the `.js` and `.d.ts` files, at any depth but the
// browser bundle's — a walk that drops the exists-check, the skip, the prefix check or the anchored pattern
// rewrites or throws where the step below pins silence.
describe("flattenDist's emitted-file guards (076 T020)", () => {
  it("is an identity that does not throw when dist/ is absent — the walk never reads a directory that is not there", () => {
    const root = pkg({ "src/x.ts": "export {};\n" });
    const result = flattenDist(root);
    expect(result.moved).toEqual([]);
    expect(result.rewritten).toEqual([]);
  });

  it("never rewrites the browser bundle, even when its specifiers resolve through the move map", () => {
    const root = pkg({
      "dist/browser/ocelle-elements.js": `import "../shared/control.js";\nexport {};\n`,
      "dist/shared/control.js": `export class Control {}\n`,
    });
    const result = flattenDist(root);
    expect(result.moved).toEqual(["shared/control.js"]);
    expect(result.rewritten).toEqual([]);
    expect(readFileSync(join(root, "dist/browser/ocelle-elements.js"), "utf8")).toBe(`import "../shared/control.js";\nexport {};\n`);
  });

  it("rewrites a nested browser directory's retained index file — the skip is the top-level bundle, not every browser directory", () => {
    const root = pkg({
      "dist/shared/control.js": `export class Control {}\n`,
      "dist/shared/browser/index.js": `import "../../shared/control.js";\nexport {};\n`,
    });
    const result = flattenDist(root);
    expect(result.moved).toEqual(["shared/control.js"]);
    expect(result.rewritten).toEqual(["shared/browser/index.js"]);
    expect(readFileSync(join(root, "dist/shared/browser/index.js"), "utf8")).toBe(`import "../../control.js";\nexport {};\n`);
  });

  it("takes only the .js and .d.ts files, leaving a source map's resolvable specifier unrewritten", () => {
    const root = pkg({
      "dist/components/atoms/ocelle-button/ocelle-button.js": `import "../../../shared/control.js";\nexport class OcelleButton {}\n`,
      "dist/components/atoms/ocelle-button/ocelle-button.js.map": `import "../../../shared/control.js";\n`,
      "dist/shared/control.js": `export class Control {}\n`,
    });
    const result = flattenDist(root);
    expect(result.moved).toEqual([
      "components/atoms/ocelle-button/ocelle-button.js",
      "components/atoms/ocelle-button/ocelle-button.js.map",
      "shared/control.js",
    ]);
    expect(result.rewritten).toEqual(["ocelle-button.js"]);
    expect(readFileSync(join(root, "dist/ocelle-button.js.map"), "utf8")).toBe(`import "../../../shared/control.js";\n`);
  });
});