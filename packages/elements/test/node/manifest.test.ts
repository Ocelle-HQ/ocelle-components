import { cpSync, existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generate, iconNames, normalise, serialise, shippedPath, sourcePath, writeManifest } from "../../scripts/manifest.ts";
import type { Manifest } from "../../scripts/manifest.ts";

// The custom-elements manifest generator (005 FR-007, US1 scenario 11; research.md R-06; reviews/phase-2/spike.md § 2;
// T017, T054), in process: the analyzer's `create` API with its Lit plugin over packages/elements/src/ocelle-*.ts, then the
// normaliser, which states the four empty member lists, expands the `IconName` type to the union of the icon names,
// drops the observed `aria-label` attribute (FR-034: a standard attribute, not a member) and members and attributes
// that are not public, and sorts keys. The raw input below is the shape the spike recorded for analyzer 0.11.0.
const repo = fileURLToPath(new URL("../../../..", import.meta.url));

const raw: Manifest = {
  schemaVersion: "1.0.0",
  readme: "",
  modules: [
    {
      kind: "javascript-module",
      path: "src/ocelle-x.ts",
      declarations: [
        {
          kind: "class",
          description: "An element.",
          name: "OcelleX",
          members: [
            { kind: "field", name: "name", privacy: "public", type: { text: "IconName | undefined" }, description: "The name.", default: "undefined", attribute: "name", reflects: true },
            { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, description: "The label.", default: "undefined", attribute: "label" },
            { kind: "field", name: "#internals", privacy: "private", readonly: true },
          ],
          attributes: [
            { name: "aria-label" },
            { name: "name", type: { text: "IconName | undefined" }, description: "The name.", default: "undefined", fieldName: "name" },
            { name: "label", type: { text: "string | undefined" }, description: "The label.", default: "undefined", fieldName: "label" },
          ],
          superclass: { name: "LitElement", package: "lit" },
          tagName: "ocelle-x",
          customElement: true,
        },
      ],
      exports: [{ kind: "js", name: "OcelleX", declaration: { name: "OcelleX", module: "src/ocelle-x.ts" } }],
    },
  ],
};

type Json = Record<string, unknown>;

/** The `index`th entry of a list, or a thrown error naming what is missing. */
function nth(list: unknown, index: number, what: string): Json {
  const found = (list as Json[] | undefined)?.[index];
  if (found === undefined) throw new Error(`no ${what}`);
  return found;
}

/** The first element declaration of a manifest. */
function declaration(manifest: Json): Json {
  return nth(nth(manifest.modules, 0, "module").declarations, 0, "declaration");
}

/** Every object's keys, depth first, each list of keys in the order the object holds them. */
function keyOrders(value: unknown): string[][] {
  if (Array.isArray(value)) return value.flatMap(keyOrders);
  if (typeof value !== "object" || value === null) return [];
  return [Object.keys(value), ...Object.values(value).flatMap(keyOrders)];
}

const untouched = structuredClone(raw);

/** An `exists` predicate for which every source exists. */
const present = (): boolean => true;

// The generator now writes dist/ paths (specs/045-manifest-dist-paths FR-001, FR-002, FR-004): the pins below that read
// the normalised manifest expect the shipped `dist/<p>.js` form of each module path and reference, and the definition
// export of each tagged element, each with the reason "the generator now writes dist/ paths". The raw input stays the
// analyzer's own shape (`src/...`).

describe("normalise(raw, names, exists)", () => {
  it("states empty slots, events, cssParts and cssProperties, expands IconName, drops aria-label and the private member", () => {
    expect(normalise(raw, ["close", "menu"], present)).toEqual({
      schemaVersion: "1.0.0",
      readme: "",
      modules: [
        {
          kind: "javascript-module",
          path: "dist/ocelle-x.js",
          declarations: [
            {
              kind: "class",
              description: "An element.",
              name: "OcelleX",
              members: [
                { kind: "field", name: "name", privacy: "public", type: { text: '"close" | "menu" | undefined' }, description: "The name.", default: "undefined", attribute: "name", reflects: true },
                { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, description: "The label.", default: "undefined", attribute: "label" },
              ],
              attributes: [
                { name: "name", type: { text: '"close" | "menu" | undefined' }, description: "The name.", default: "undefined", fieldName: "name" },
                { name: "label", type: { text: "string | undefined" }, description: "The label.", default: "undefined", fieldName: "label" },
              ],
              slots: [],
              events: [],
              cssParts: [],
              cssProperties: [],
              superclass: { name: "LitElement", package: "lit" },
              tagName: "ocelle-x",
              customElement: true,
            },
          ],
          exports: [
            { kind: "js", name: "OcelleX", declaration: { name: "OcelleX", module: "dist/ocelle-x.js" } },
            { kind: "custom-element-definition", name: "ocelle-x", declaration: { name: "OcelleX", module: "dist/ocelle-x.js" } },
          ],
        },
      ],
    });
  });

  it("sorts the keys of every object, and leaves lists in their order", () => {
    const orders = keyOrders(normalise(raw, ["close", "menu"], present));
    expect(orders.filter((keys) => keys.join() !== [...keys].sort().join())).toEqual([]);
    expect(orders[0]).toEqual(["modules", "readme", "schemaVersion"]);
  });

  it("orders the modules by path, whatever order the analyzer read them in", () => {
    const module = (path: string): Json => ({ kind: "javascript-module", path, declarations: [], exports: [] });
    const out = normalise({ ...raw, modules: [module("src/ocelle-zeta.ts"), module("src/ocelle-alpha.ts"), module("src/ocelle-mid.ts")] }, [], present);
    expect((out.modules as Json[]).map((each) => each.path)).toEqual(["dist/ocelle-alpha.js", "dist/ocelle-mid.js", "dist/ocelle-zeta.js"]);
  });

  it("orders the modules by code point, not by locale: upper case before lower case, '-' before '.' (phase 2 review R1-06)", () => {
    const module = (path: string): Json => ({ kind: "javascript-module", path, declarations: [], exports: [] });
    const paths = ["src/ocelle-b.ts", "src/ocelle-icon.ts", "src/ocelle-B.ts", "src/ocelle-icon-row.ts", "src/ocelle-a.ts"];
    const out = normalise({ ...raw, modules: paths.map(module) }, [], present);
    expect((out.modules as Json[]).map((each) => each.path)).toEqual(["dist/ocelle-B.js", "dist/ocelle-a.js", "dist/ocelle-b.js", "dist/ocelle-icon-row.js", "dist/ocelle-icon.js"]);
  });

  it("keeps two modules with the same path in the order the analyzer gave them", () => {
    const module = (path: string, name: string): Json => ({ kind: "javascript-module", path, declarations: [{ kind: "function", name }], exports: [] });
    const out = normalise({ ...raw, modules: [module("src/ocelle-x.ts", "first"), module("src/ocelle-a.ts", "other"), module("src/ocelle-x.ts", "second")] }, [], present);
    expect((out.modules as Json[]).map((each) => [each.path, (each.declarations as Json[])[0]?.name]), "the generator now writes dist/ paths").toEqual([
      ["dist/ocelle-a.js", "other"],
      ["dist/ocelle-x.js", "first"],
      ["dist/ocelle-x.js", "second"],
    ]);
  });

  it("keeps lists that the analyzer stated, and leaves raw untouched", () => {
    const stated = structuredClone(raw);
    declaration(stated).slots = [{ name: "icon", description: "The icon." }];
    expect(declaration(normalise(stated, [], present)).slots).toEqual([{ description: "The icon.", name: "icon" }]);
    expect(raw).toEqual(untouched);
    expect(declaration(raw)).not.toHaveProperty("slots");
  });

  it("expands IconName only as a whole word", () => {
    const named = structuredClone(raw);
    nth(declaration(named).members, 1, "member").type = { text: "IconNames | MyIconName" };
    expect(nth(declaration(normalise(named, ["close"], present)).members, 1, "member").type).toEqual({ text: "IconNames | MyIconName" });
  });
});

describe("normalise(raw, names): what is not an element, and members that are not public", () => {
  it("drops entries that are not objects and leaves declarations that are not custom elements as they are", () => {
    const helper = { kind: "function", name: "helper", members: [{ kind: "field", name: "x" }] };
    const junk: Manifest = { ...raw, modules: [null, "module", [], { path: "src/helper.ts", declarations: [null, 3, [], helper] }, ...(raw.modules as unknown[])] };
    const out = normalise(junk, [], present);
    expect((out.modules as Json[]).map((module) => module.path)).toEqual(["dist/helper.js", "dist/ocelle-x.js"]);
    expect(nth(out.modules, 0, "module").declarations).toEqual([helper]);
  });

  it("drops protected members with the attributes of dropped members, and keeps an observed attribute that is not a member's", () => {
    const changed = structuredClone(raw);
    const element = declaration(changed);
    (element.members as Json[]).push({ kind: "field", name: "cache", privacy: "protected", description: "A cache." });
    (element.attributes as Json[]).push({ name: "cache", fieldName: "cache", description: "A cache." }, { name: "tone", description: "An observed attribute." });
    const out = declaration(normalise(changed, [], present));
    expect({ members: (out.members as Json[]).map((member) => member.name), attributes: (out.attributes as Json[]).map((attribute) => attribute.name) }).toEqual({
      members: ["name", "label"],
      attributes: ["name", "label", "tone"],
    });
  });
});

describe("normalise(raw, names): the observed standard attributes (specs/010-feedback-forms FR-034; T022a, T030)", () => {
  it("drops aria-label, role, hidden, form, aria-invalid, aria-required, aria-disabled and aria-description, and keeps an attribute of the element's own without a field", () => {
    const changed = structuredClone(raw);
    const standard = ["role", "hidden", "form", "aria-invalid", "aria-required", "aria-disabled", "aria-description"];
    (declaration(changed).attributes as Json[]).push(...standard.map((name) => ({ name })), { name: "value", type: { text: "string" }, default: '""', description: "The default value." });
    expect((declaration(normalise(changed, [], present)).attributes as Json[]).map((attribute) => attribute.name)).toEqual(["name", "label", "value"]);
  });
});

// specs/010-feedback-forms operator round 3 (reviews/phase-3/round-3.md, O3-01; T041c): the fold(raw) tests of T036 are
// removed with fold itself. They pinned the rule the operator replaced at the landing of PR #49 ("Main's rule +
// FormControl"): an internal base's members are listed on the element with inheritedFrom, and its superclass is kept as
// the analyzer writes it, as mission 008 does for src/overlay.ts (constitution VIII: the reason for replacing pinned
// tests, recorded here).
describe("normalise(raw, names): what an element inherits from an internal base (specs/010-feedback-forms O3-01; T041c)", () => {
  it("rewrites a member's and an attribute's inheritedFrom module and the declaration's superclass module to the shipped path (the generator now writes dist/ paths)", () => {
    const from = { name: "FormControl", module: "src/form-control.ts" };
    const changed = structuredClone(raw);
    const element = declaration(changed);
    element.superclass = { name: "FormControl", module: "/src/form-control.ts" };
    (element.members as Json[]).push({ kind: "field", name: "required", privacy: "public", type: { text: "boolean" }, description: "Required.", attribute: "required", inheritedFrom: from });
    (element.attributes as Json[]).push({ name: "required", fieldName: "required", type: { text: "boolean" }, description: "Required.", inheritedFrom: from });
    const out = declaration(normalise(changed, [], present));
    const inherited = (list: unknown): unknown[] => ((list ?? []) as Json[]).map((each) => [each.name, each.inheritedFrom ?? null]);
    expect({ superclass: out.superclass, members: inherited(out.members), attributes: inherited(out.attributes) }, "the generator now writes dist/ paths").toEqual({
      superclass: { module: "dist/form-control.js", name: "FormControl" },
      members: [["name", null], ["label", null], ["required", { module: "dist/form-control.js", name: "FormControl" }]],
      attributes: [["name", null], ["label", null], ["required", { module: "dist/form-control.js", name: "FormControl" }]],
    });
  });
});

describe("normalise(raw, names): standard attributes (012 research.md R-15; tasks.md T033)", () => {
  it("keeps a standard attribute the element declares with a description, and drops one it observes without declaring", () => {
    const declared = structuredClone(raw);
    (declaration(declared).attributes as Json[])[0] = { name: "aria-label", type: { text: "string" }, description: "Moved onto the inner control." };
    expect({
      declared: (declaration(normalise(declared, [], present)).attributes as Json[]).map((attribute) => attribute.name),
      undeclared: (declaration(normalise(raw, [], present)).attributes as Json[]).map((attribute) => attribute.name),
      blank: (declaration(normalise({ ...structuredClone(raw), modules: [{ ...nth(raw.modules, 0, "module"), declarations: [{ ...declaration(raw), attributes: [{ name: "aria-label", description: "" }] }] }] }, [], present)).attributes as Json[]).map((attribute) => attribute.name),
    }).toEqual({ declared: ["aria-label", "name", "label"], undeclared: ["name", "label"], blank: [] });
  });
});

describe("iconNames(text of src/shared/icons.ts)", () => {
  it.each([
    { label: "a union, after other statements", text: 'export type Other = "x" | "y";\nexport type IconName = "close" | "menu";\n', names: ["close", "menu"] },
    { label: "one name", text: 'export type IconName = "close";\n', names: ["close"] },
    { label: "a member that is not a string literal, skipped", text: 'export type IconName = "close" | Other | 3 | "menu";\n', names: ["close", "menu"] },
    { label: "no IconName alias", text: 'export type Other = "close";\nexport const icons = {};\n', names: [] },
  ])("reads $label", ({ text, names }) => {
    expect(iconNames(text)).toEqual(names);
  });
});

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A temporary repository root with `files` at their paths. */
function root(files: Readonly<Record<string, string>>): string {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-manifest-"));
  made.push(dir);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

const element = (tag: string): string =>
  `import { LitElement } from "lit";\n\n/**\n * An element.\n *\n * @tagname ${tag}\n */\nexport class E extends LitElement {\n  static override properties = { name: {} };\n\n  /**\n   * A name.\n   *\n   * @default undefined\n   */\n  declare name: IconName | undefined;\n}\n`;

/** A base class in `file`: the properties `open` (Boolean, reflected) and `label`, each described. */
const base = (name: string): string =>
  `import { LitElement } from "lit";\n\n/** A base. */\nexport class ${name} extends LitElement {\n  static override properties = { open: { type: Boolean, reflect: true }, label: { type: String } };\n\n  /**\n   * Whether it is open.\n   *\n   * @default false\n   */\n  declare open: boolean;\n\n  /**\n   * The label.\n   *\n   * @default undefined\n   */\n  declare label: string | undefined;\n}\n`;

/** An element class `name` with the tag `tag`, a subclass of `base` imported from `module`. */
const subclass = (tag: string, name: string, base: string, module: string): string =>
  `import { ${base} } from "./${module}";\n\n/**\n * An element.\n *\n * @tagname ${tag}\n */\nexport class ${name} extends ${base} {}\n`;

describe("generate(root) on other element sources", () => {
  // 008 research.md R-01, operator decision "analyse, then drop it" (2026-11-14): this replaces the pinned rule
  // "reads every src/ocelle-*.ts, its modules in path order, and nothing else of src/" with a stricter one. The
  // generator must read src/overlay.ts too, so an element's members inherited from the overlays' internal base are
  // listed with inheritedFrom, with no internal module published. Op 063 extends that proof to a reachable helper
  // and keeps an unreferenced file outside the analyzer input.
  it("inherits from overlay.ts and a reachable helper while publishing only ordered element modules", async () => {
    const dir = root({
      "packages/elements/src/ocelle-zeta.ts": element("ocelle-zeta"),
      "packages/elements/src/ocelle-alpha.ts": subclass("ocelle-alpha", "Alpha", "OcelleOverlay", "overlay.ts"),
      "packages/elements/src/ocelle-beta.ts": subclass("ocelle-beta", "Beta", "HelperBase", "helper.ts"),
      "packages/elements/src/overlay.ts": base("OcelleOverlay"),
      "packages/elements/src/helper.ts": base("HelperBase"),
      "packages/elements/src/unrelated.ts": `export class HelperBase { /** An unrelated field. */ declare unrelated: boolean; }`,
      "packages/elements/src/ocelle-alpha.test.js": element("ocelle-test"),
    });
    const manifest = await generate(dir);
    const modules = manifest.modules as Json[];
    const of = (path: string): Json => {
      const found = ((modules.find((module) => module.path === path)?.declarations ?? []) as Json[])[0];
      expect(found, `${path} is a published module with a declaration (the generator now writes dist/ paths)`).toBeDefined();
      return found ?? {};
    };
    const inherited = (entry: Json, list: "members" | "attributes"): unknown[] => ((entry[list] ?? []) as Json[]).map((each) => [each.name, each.inheritedFrom ?? null]);
    const from = { name: "OcelleOverlay", module: "dist/overlay.js" };
    const helper = { name: "HelperBase", module: "dist/helper.js" };
    const observed = {
      paths: modules.map((module) => module.path),
      declarations: modules.flatMap((module) => ((module.declarations ?? []) as Json[]).map((each) => each.name)),
      alpha: { members: inherited(of("dist/ocelle-alpha.js"), "members"), attributes: inherited(of("dist/ocelle-alpha.js"), "attributes") },
      beta: { members: inherited(of("dist/ocelle-beta.js"), "members"), attributes: inherited(of("dist/ocelle-beta.js"), "attributes") },
    };
    expect(observed).toEqual({
      paths: ["dist/ocelle-alpha.js", "dist/ocelle-beta.js", "dist/ocelle-zeta.js"],
      declarations: ["Alpha", "Beta", "E"],
      alpha: { members: [["open", from], ["label", from]], attributes: [["open", from], ["label", from]] },
      beta: { members: [["open", helper], ["label", helper]], attributes: [["open", helper], ["label", helper]] },
    });
  });

  it("inherits a nested grandbase through a shared internal base and a published superclass", async () => {
    const dir = root({
      "packages/elements/src/ocelle-alpha.ts": subclass("ocelle-alpha", "Alpha", "Middle", "form-control.ts"),
      "packages/elements/src/ocelle-beta.ts": subclass("ocelle-beta", "Beta", "Middle", "form-control.ts"),
      "packages/elements/src/ocelle-zeta.ts": subclass("ocelle-zeta", "Zeta", "Alpha", "ocelle-alpha.ts"),
      "packages/elements/src/form-control.ts": `import { Grand } from "./helpers/grand.ts";
export class Middle extends Grand { /** The middle property. */ declare middle: string; }`,
      "packages/elements/src/helpers/grand.ts": `import { LitElement } from "lit";
/** The grandbase.
 * @fires {CustomEvent<string>} grand-changed - The grand event.
 */
export class Grand extends LitElement {
  static override properties = { grand: { type: String, reflect: true } };
  /** The grand property. */
  declare grand: string;
}`,
      "packages/elements/src/helpers/unrelated.ts": `export class Grand { /** An unrelated field. */ declare unrelated: boolean; }`,
      "packages/elements/src/node_modules/lit/index.ts": `export class LitElement { /** An external field. */ declare external: boolean; }`,
    });
    const modules = (await generate(dir)).modules as Json[];
    const middle = { name: "Middle", module: "dist/form-control.js" };
    const grand = { name: "Grand", module: "dist/helpers/grand.js" };
    const inherited = (entry: Json, key: string): unknown[] =>
      (entry[key] as Json[]).map(({ name, inheritedFrom }) => [name, inheritedFrom]);
    const entries = modules.map((module) => {
      const entry = declaration({ modules: [module] });
      return {
        path: module.path,
        declarations: (module.declarations as Json[]).map(({ name }) => name),
        superclass: entry.superclass,
        members: inherited(entry, "members"),
        attributes: inherited(entry, "attributes"),
        events: inherited(entry, "events"),
      };
    });
    const expected = {
      members: [["middle", middle], ["grand", grand]],
      attributes: [["grand", grand]],
      events: [["grand-changed", grand]],
    };
    expect(entries).toEqual([
      { path: "dist/ocelle-alpha.js", declarations: ["Alpha"], superclass: { name: "Middle", module: "dist/form-control.js" }, ...expected },
      { path: "dist/ocelle-beta.js", declarations: ["Beta"], superclass: { name: "Middle", module: "dist/form-control.js" }, ...expected },
      { path: "dist/ocelle-zeta.js", declarations: ["Zeta"], superclass: { name: "Alpha", module: "dist/ocelle-alpha.js" }, ...expected },
    ]);
  });

  it("rejects a reachable superclass cycle before calling the analyzer", async () => {
    const dir = root({
      "packages/elements/src/ocelle-alpha.ts": subclass("ocelle-alpha", "Alpha", "First", "helpers/first.ts"),
      "packages/elements/src/helpers/first.ts": `import { Second } from "./second.ts"; export class First extends Second {}`,
      "packages/elements/src/helpers/second.ts": `import { First } from "./first.ts"; export class Second extends First {}`,
    });
    await expect(generate(dir)).rejects.toThrow("superclass cycle at src/helpers/first.ts: First");
  });

  it("rejects a relative superclass outside the package source tree", async () => {
    const dir = root({
      "packages/elements/src/ocelle-alpha.ts": subclass("ocelle-alpha", "Alpha", "Outside", "../outside.ts"),
      "packages/elements/outside.ts": base("Outside"),
    });
    await expect(generate(dir)).rejects.toThrow("superclass source escapes src/: ../outside.ts");
  });

  it("leaves IconName unexpanded without src/shared/icons.ts", async () => {
    const dir = root({ "packages/elements/src/ocelle-alpha.ts": element("ocelle-alpha") });
    expect(nth(declaration(await generate(dir)).members, 0, "member").type).toEqual({ text: "IconName | undefined" });
  });

  it("expands IconName from src/shared/icons.ts, the shared module's home since the probe's shared-module move", async () => {
    const dir = root({
      "packages/elements/src/ocelle-alpha.ts": element("ocelle-alpha"),
      "packages/elements/src/shared/icons.ts": 'export type IconName = "close" | "menu";\n',
    });
    expect(nth(declaration(await generate(dir)).members, 0, "member").type).toEqual({ text: '"close" | "menu" | undefined' });
  });

  // R-1, R-9: nested discovery names directories — a file sitting directly under a layer directory is not an element
  // source, even when its name matches the element pattern (the tag scan's isDirectory guard, 065's re-probe slice).
  it("ignores a file directly under a layer directory, even when its name matches the element pattern", async () => {
    const dir = root({
      "packages/elements/src/ocelle-alpha.ts": element("ocelle-alpha"),
      "packages/elements/src/components/atoms/ocelle-stray": "",
    });
    const manifest = await generate(dir);
    expect((manifest.modules as Json[]).map((module) => module.path)).toEqual(["dist/ocelle-alpha.js"]);
  });

  // The layer scan names directories too: a file directly under src/components/ is not a layer, so the scan never
  // reads its (nonexistent) entries — dropping the isDirectory filter would throw ENOTDIR instead.
  it("ignores a file directly under src/components/, which is not a layer directory", async () => {
    const dir = root({
      "packages/elements/src/ocelle-alpha.ts": element("ocelle-alpha"),
      "packages/elements/src/components/stray": "",
    });
    const manifest = await generate(dir);
    expect((manifest.modules as Json[]).map((module) => module.path)).toEqual(["dist/ocelle-alpha.js"]);
  });
});

/**
 * An internal base class `name`: a reflected property, a getter, a method, a focus() override and observed standard
 * attributes.
 */
const controlBase = (name: string): string => `import { LitElement } from "lit";

/** A base. */
export class ${name} extends LitElement {
  static override properties = { name: { type: String, reflect: true } };

  /** The observed standard attributes. */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "aria-label", "form", "aria-invalid"];
  }

  /**
   * The name.
   *
   * @default ""
   */
  declare name: string;

  /** The owning form. */
  get form(): HTMLFormElement | null {
    return null;
  }

  /** Whether it is valid. */
  checkValidity(): boolean {
    return true;
  }

  /** Focuses the inner control. */
  override focus(options?: FocusOptions): void {
    super.focus(options);
  }

  /** A seam. */
  protected seam(): void {}
}
`;

/** An element class `name` with the tag `tag`, derived from `base` imported from `module`, with a property of its own. */
const derived = (tag: string, name: string, base: string, module: string): string => `import { ${base} } from "./${module}";

/**
 * An element.
 *
 * @tagname ${tag}
 */
export class ${name} extends ${base} {
  static override properties = { label: {} };

  /**
   * The label.
   *
   * @default undefined
   */
  declare label: string | undefined;
}
`;

// specs/010-feedback-forms operator round 3 (reviews/phase-3/round-3.md, O3-01; T041c): this replaces T030's pinned
// rule "folds the base's public members and attributes into the element's entry ... and adds no module, superclass or
// inheritedFrom naming the base's source". The operator chose mission 008's rule with src/form-control.ts as a second
// named base beside src/overlay.ts: the base's members are listed on the element with inheritedFrom, the superclass is
// kept as the analyzer writes it and base modules are not published. Op 063 extends the same coverage to a reachable
// base with a different filename.
describe("generate(root) on an element derived from an internal base class (specs/010-feedback-forms FR-034, #27, O3-01; T030, T041c)", () => {
  it("retains form-control and helper origins and public members while omitting internal modules", async () => {
    const dir = root({
      "packages/elements/src/form-control.ts": controlBase("FormControl"),
      "packages/elements/src/base-control.ts": controlBase("BaseControl"),
      "packages/elements/src/ocelle-alpha.ts": derived("ocelle-alpha", "Alpha", "FormControl", "form-control.ts"),
      "packages/elements/src/ocelle-beta.ts": derived("ocelle-beta", "Beta", "BaseControl", "base-control.ts"),
    });
    const manifest = await generate(dir);
    const modules = manifest.modules as Json[];
    const of = (path: string): Json => {
      const found = ((modules.find((module) => module.path === path)?.declarations ?? []) as Json[])[0];
      expect(found, `${path} is a published module with a declaration (the generator now writes dist/ paths)`).toBeDefined();
      return found ?? {};
    };
    const inherited = (entry: Json, list: "members" | "attributes"): unknown[] => ((entry[list] ?? []) as Json[]).map((each) => [each.name, each.inheritedFrom ?? null]);
    const alpha = of("dist/ocelle-alpha.js");
    const beta = of("dist/ocelle-beta.js");
    const focus = (alpha.members as Json[] | undefined)?.find((member) => member.name === "focus");
    const from = { name: "FormControl", module: "dist/form-control.js" };
    const other = { name: "BaseControl", module: "dist/base-control.js" };
    const observed = {
      paths: modules.map((module) => module.path),
      declarations: modules.flatMap((module) => ((module.declarations ?? []) as Json[]).map((each) => each.name)),
      alpha: { members: inherited(alpha, "members"), attributes: inherited(alpha, "attributes"), superclass: alpha.superclass },
      focus: { kind: focus?.kind, parameters: focus?.parameters, described: typeof focus?.description === "string" && focus.description !== "" },
      beta: { members: inherited(beta, "members"), attributes: inherited(beta, "attributes") },
    };
    expect(observed).toEqual({
      paths: ["dist/ocelle-alpha.js", "dist/ocelle-beta.js"],
      declarations: ["Alpha", "Beta"],
      alpha: {
        members: [["label", null], ["name", from], ["form", from], ["checkValidity", from], ["focus", from]],
        attributes: [["label", null], ["name", from]],
        superclass: { name: "FormControl", module: "dist/form-control.js" },
      },
      focus: { kind: "method", parameters: [{ name: "options", optional: true, type: { text: "FocusOptions" } }], described: true },
      beta: {
        members: [["label", null], ["name", other], ["form", other], ["checkValidity", other], ["focus", other]],
        attributes: [["label", null], ["name", other]],
      },
    });
  });
});

describe("writeManifest(root)", () => {
  it("writes packages/elements/custom-elements.json from the root's element source, as serialise(generate(root))", async () => {
    const dir = root({});
    cpSync(join(repo, "packages/elements/src"), join(dir, "packages/elements/src"), { recursive: true });
    await writeManifest(dir);
    expect(readFileSync(join(dir, "packages/elements/custom-elements.json"), "utf8")).toBe(serialise(await generate(dir)));
    expect(readFileSync(join(dir, "packages/elements/custom-elements.json"), "utf8")).toContain('"tagName": "ocelle-icon"');
  });
});

describe("serialise(manifest)", () => {
  it("writes JSON with two-space indentation and one trailing newline", () => {
    expect(serialise({ b: [1], a: "x" })).toBe('{\n  "b": [\n    1\n  ],\n  "a": "x"\n}\n');
  });
});

/**
 * The type of `name`: the union of exactly the eighteen names of the set, in the order of spec US2 scenario 1, or
 * undefined (US2-1, FR-018).
 */
const unionOfTheSet =
  '"chevron-start" | "chevron-end" | "chevron-up" | "chevron-down" | "arrow-start" | "arrow-end" | "menu" | "close" | "folder" | "file" | "search" | "table" | "copy" | "inbox" | "history" | "settings" | "notifications" | "appearance" | undefined';

type Described = Record<string, unknown>;

/** Whether an entry has a non-empty description. */
const hasDescription = (entry: Described): boolean => typeof entry.description === "string" && entry.description !== "";

/** Entries sorted by name. */
const byName = <T extends Described>(entries: readonly T[]): T[] => [...entries].sort((a, b) => String(a.name).localeCompare(String(b.name)));

/**
 * The element declaration of one module of the repository's manifest, projected to what contracts/elements.md states:
 * each public member's type, attribute, whether it reflects and its default, each attribute's field and optionally
 * its type and default, each event's detail type, the slot, part and CSS property names, and whether each has a
 * description. Lists are sorted by name.
 */
async function declared(path: string, includeAttributeTypesAndDefaults = false): Promise<unknown> {
  const manifest = await generate(repo);
  const modules = manifest.modules as { path: string; declarations: Described[] }[];
  const [element] = modules.find((module) => module.path === path)?.declarations ?? [];
  if (element === undefined) return undefined;
  const list = (key: string): Described[] => byName((element[key] ?? []) as Described[]);
  return {
    name: element.name,
    tagName: element.tagName,
    members: list("members").map((member) => ({
      name: member.name,
      type: (member.type as { text?: unknown } | undefined)?.text,
      attribute: member.attribute,
      reflects: member.reflects === true,
      default: member.default,
      described: hasDescription(member),
    })),
    attributes: list("attributes").map((attribute) => ({
      name: attribute.name,
      fieldName: attribute.fieldName,
      described: hasDescription(attribute),
      ...(includeAttributeTypesAndDefaults ? { type: (attribute.type as { text?: unknown } | undefined)?.text, default: attribute.default } : {}),
    })),
    events: list("events").map((event) => ({ name: event.name, type: (event.type as { text?: unknown } | undefined)?.text, described: hasDescription(event) })),
    slots: list("slots").map((slot) => ({ name: slot.name, described: hasDescription(slot) })),
    cssParts: list("cssParts").map((part) => ({ name: part.name, described: hasDescription(part) })),
    cssProperties: list("cssProperties").map((property) => property.name),
  };
}

/** The attributes `ocelle-button` moves onto its inner control, in the order it declares them (012 FR-009). */
const moved = ["aria-expanded", "aria-controls", "aria-current", "aria-haspopup", "aria-pressed", "aria-label", "aria-labelledby", "aria-describedby", "title"];

describe("generate(root) on the repository's element source", () => {
  it("declares only the public class in the popover module", async () => {
    const manifest = await generate(repo);
    const module = (manifest.modules as Json[]).find((entry) => entry.path === "dist/ocelle-anchored-popover.js");
    const declarations = (module?.declarations as Json[] | undefined)?.map(({ kind, name }) => ({ kind, name }));
    expect(declarations).toEqual([{ kind: "class", name: "OcelleAnchoredPopover" }]);
  });

  it("describes the popover's exact public properties, close method, slots and parts", async () => {
    expect(await declared("dist/ocelle-anchored-popover.js")).toMatchObject({
      name: "OcelleAnchoredPopover",
      tagName: "ocelle-anchored-popover",
      members: [
        { name: "close", described: true },
        { name: "label", attribute: "label", described: true },
        { name: "placement", attribute: "placement", default: '"below"', described: true },
      ],
      attributes: [
        { name: "label", fieldName: "label", described: true },
        { name: "placement", fieldName: "placement", described: true },
      ],
      slots: [{ name: "", described: true }, { name: "trigger", described: true }],
      cssParts: [{ name: "surface", described: true }, { name: "trigger", described: true }],
      events: [],
      cssProperties: [],
    });
  });

  it("declares ocelle-icon with its tag name, class, name (the union of the eighteen names) and label with types, defaults and attributes, name reflected and label not, and no slot, event, part or CSS property (US1 scenario 11, US2 scenario 1)", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    expect(manifest.schemaVersion).toBe("1.0.0");
    expect(modules.map((module) => module.path), "ocelle-icon in the generated manifest, which now writes dist/ paths").toEqual([
      "dist/ocelle-action-row.js",
      "dist/ocelle-anchored-popover.js",
      "dist/ocelle-app-shell.js",
      "dist/ocelle-brand-mark.js",
      "dist/ocelle-breadcrumbs.js",
      "dist/ocelle-button.js",
      "dist/ocelle-card.js",
      "dist/ocelle-code-block.js",
      "dist/ocelle-context-sidebar.js",
      "dist/ocelle-copy-field.js",
      "dist/ocelle-data-table.js",
      "dist/ocelle-dialog.js",
      "dist/ocelle-disclosure.js",
      "dist/ocelle-drawer.js",
      "dist/ocelle-empty-state.js",
      "dist/ocelle-event-timeline.js",
      "dist/ocelle-evidence-chain.js",
      "dist/ocelle-evidence-step.js",
      "dist/ocelle-fact.js",
      "dist/ocelle-facts.js",
      "dist/ocelle-form-input.js",
      "dist/ocelle-form-select.js",
      "dist/ocelle-form-textarea.js",
      "dist/ocelle-icon.js",
      "dist/ocelle-link.js",
      "dist/ocelle-list-detail.js",
      "dist/ocelle-listbox.js",
      "dist/ocelle-metric.js",
      "dist/ocelle-nav-item.js",
      "dist/ocelle-nav-pill.js",
      "dist/ocelle-notice.js",
      "dist/ocelle-option.js",
      "dist/ocelle-page-header.js",
      "dist/ocelle-personal-rail.js",
      "dist/ocelle-pill-tag.js",
      "dist/ocelle-progress.js",
      "dist/ocelle-scroller.js",
      "dist/ocelle-section-header.js",
      "dist/ocelle-segment.js",
      "dist/ocelle-segmented-choice.js",
      "dist/ocelle-skip-link.js",
      "dist/ocelle-status-indicator.js",
      "dist/ocelle-step-indicator.js",
      "dist/ocelle-tab-panel.js",
      "dist/ocelle-tab.js",
      "dist/ocelle-tabs.js",
      "dist/ocelle-timeline-event.js",
      "dist/ocelle-tooltip.js",
      "dist/ocelle-top-bar.js",
      "dist/ocelle-workflow-board.js",
      "dist/ocelle-workflow-canvas.js",
      "dist/ocelle-workflow-lane.js",
      "dist/ocelle-workflow-node.js",
    ]);
    const [canvas] = modules.find((module) => module.path === "dist/ocelle-workflow-canvas.js")?.declarations ?? [];
    expect(canvas?.events).toEqual([
      { name: "ocelle-workflow-canvas-connection-request", description: "A proposed connection edit using stable step and outcome identifiers.", type: { text: "CustomEvent<WorkflowCanvasConnectionRequestDetail>" } },
      { name: "ocelle-workflow-canvas-viewport-request", description: "A proposed pan, zoom, fit or named reveal viewport.", type: { text: "CustomEvent<WorkflowCanvasViewportRequestDetail>" } },
      { name: "ocelle-workflow-canvas-position-request", description: "The requested absolute graph position of a step in author mode.", type: { text: "CustomEvent<WorkflowCanvasPositionRequestDetail>" } },
      { name: "ocelle-workflow-node-select", description: "The original bubbling request from the native node action.", type: { text: "CustomEvent<{nodeId: string}>" } },
    ]);
    const [icon] = modules.find((module) => module.path === "dist/ocelle-icon.js")?.declarations ?? [];
    expect(icon).toMatchObject({
      kind: "class",
      name: "OcelleIcon",
      tagName: "ocelle-icon",
      customElement: true,
      slots: [],
      events: [],
      cssParts: [],
      cssProperties: [],
    });
    const members = (icon?.members as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(members, "public icon properties with the full name union").toEqual([
      { kind: "field", name: "name", privacy: "public", type: { text: unionOfTheSet }, default: "undefined", attribute: "name", reflects: true, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
    ]);
    const attributes = (icon?.attributes as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(attributes).toEqual([
      { name: "name", fieldName: "name", type: { text: unionOfTheSet }, default: "undefined", described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
    ]);
  });

  it('declares ocelle-brand-mark with its tag name, class, ground ("chrome" | undefined) and tone ("mono" | undefined), reflected, and label (string | undefined), not reflected, each with the default undefined, and no slot, event, part or CSS property (US4 scenario 12)', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [mark] = modules.find((module) => module.path === "dist/ocelle-brand-mark.js")?.declarations ?? [];
    expect(mark, "ocelle-brand-mark in the generated manifest, which now writes dist/ paths").toMatchObject({
      kind: "class",
      name: "OcelleBrandMark",
      tagName: "ocelle-brand-mark",
      customElement: true,
      slots: [],
      events: [],
      cssParts: [],
      cssProperties: [],
    });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(described(mark?.members)).toEqual([
      { kind: "field", name: "ground", privacy: "public", type: { text: '"chrome" | undefined' }, default: "undefined", attribute: "ground", reflects: true, described: true },
      { kind: "field", name: "tone", privacy: "public", type: { text: '"mono" | undefined' }, default: "undefined", attribute: "tone", reflects: true, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
    ]);
    expect(described(mark?.attributes)).toEqual([
      { name: "ground", fieldName: "ground", type: { text: '"chrome" | undefined' }, default: "undefined", described: true },
      { name: "tone", fieldName: "tone", type: { text: '"mono" | undefined' }, default: "undefined", described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
    ]);
  });

  it("declares ocelle-listbox per contracts/elements.md: value (string, not reflected, default empty) and label, the change and activate events with their { value } detail, the default slot and the list part (014 FR-055)", async () => {
    const listbox = await declared("dist/ocelle-listbox.js");
    expect(listbox, "ocelle-listbox in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleListbox",
      tagName: "ocelle-listbox",
      members: [
        { name: "label", type: "string | undefined", attribute: "label", reflects: false, default: "undefined", described: true },
        { name: "value", type: "string", attribute: "value", reflects: false, default: '""', described: true },
      ],
      attributes: [
        { name: "label", fieldName: "label", described: true },
        { name: "value", fieldName: "value", described: true },
      ],
      events: [
        { name: "ocelle-listbox-activate", type: "CustomEvent<{ value: string }>", described: true },
        { name: "ocelle-listbox-change", type: "CustomEvent<{ value: string }>", described: true },
      ],
      slots: [{ name: "", described: true }],
      cssParts: [{ name: "list", described: true }],
      cssProperties: [],
    });
  });

  it("declares ocelle-option per contracts/elements.md: value (string, reflected) and disabled (boolean, reflected, default false), the default and icon slots, no event, part or CSS property (014 FR-055)", async () => {
    const option = await declared("dist/ocelle-option.js");
    expect(option, "ocelle-option in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleOption",
      tagName: "ocelle-option",
      members: [
        { name: "disabled", type: "boolean", attribute: "disabled", reflects: true, default: "false", described: true },
        { name: "value", type: "string", attribute: "value", reflects: true, default: expect.any(String) as unknown, described: true },
      ],
      attributes: [
        { name: "disabled", fieldName: "disabled", described: true },
        { name: "value", fieldName: "value", described: true },
      ],
      events: [],
      slots: [
        { name: "", described: true },
        { name: "icon", described: true },
      ],
      cssParts: [],
      cssProperties: [],
    });
  });

  it("declares ocelle-tabs per contracts/elements.md: value (string, not reflected) and label, the change event with its { value } detail, the default slot and the tablist and panels parts (014 FR-055, phase 3)", async () => {
    const tabs = await declared("dist/ocelle-tabs.js");
    expect(tabs, "ocelle-tabs in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleTabs",
      tagName: "ocelle-tabs",
      members: [
        { name: "label", type: "string | undefined", attribute: "label", reflects: false, default: "undefined", described: true },
        { name: "value", type: "string", attribute: "value", reflects: false, default: expect.any(String) as unknown, described: true },
      ],
      attributes: [
        { name: "label", fieldName: "label", described: true },
        { name: "value", fieldName: "value", described: true },
      ],
      events: [{ name: "ocelle-tabs-change", type: "CustomEvent<{ value: string }>", described: true }],
      slots: [{ name: "", described: true }],
      cssParts: [
        { name: "panels", described: true },
        { name: "tablist", described: true },
      ],
      cssProperties: [],
    });
  });

  it("declares ocelle-tab per contracts/elements.md: value (string, reflected) and disabled (boolean, reflected, default false), the default and icon slots, no event, part or CSS property (014 FR-055, phase 3)", async () => {
    const tab = await declared("dist/ocelle-tab.js");
    expect(tab, "ocelle-tab in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleTab",
      tagName: "ocelle-tab",
      members: [
        { name: "disabled", type: "boolean", attribute: "disabled", reflects: true, default: "false", described: true },
        { name: "value", type: "string", attribute: "value", reflects: true, default: expect.any(String) as unknown, described: true },
      ],
      attributes: [
        { name: "disabled", fieldName: "disabled", described: true },
        { name: "value", fieldName: "value", described: true },
      ],
      events: [],
      slots: [
        { name: "", described: true },
        { name: "icon", described: true },
      ],
      cssParts: [],
      cssProperties: [],
    });
  });

  it("declares ocelle-tab-panel per contracts/elements.md: no property, attribute, event, part or CSS property, and the default slot (014 FR-055, phase 3)", async () => {
    const panel = await declared("dist/ocelle-tab-panel.js");
    expect(panel, "ocelle-tab-panel in the generated manifest, which now writes dist/ paths").toEqual({ name: "OcelleTabPanel", tagName: "ocelle-tab-panel", members: [], attributes: [], events: [], slots: [{ name: "", described: true }], cssParts: [], cssProperties: [] });
  });

  it("declares ocelle-segmented-choice per contracts/elements.md: value (string, not reflected), label and joined (boolean, reflected, default false), the change event with its { value } detail, the default slot and no part (014 FR-055, phase 4)", async () => {
    const group = await declared("dist/ocelle-segmented-choice.js");
    expect(group, "ocelle-segmented-choice in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleSegmentedChoice",
      tagName: "ocelle-segmented-choice",
      members: [
        { name: "joined", type: "boolean", attribute: "joined", reflects: true, default: "false", described: true },
        { name: "label", type: "string | undefined", attribute: "label", reflects: false, default: "undefined", described: true },
        { name: "value", type: "string", attribute: "value", reflects: false, default: expect.any(String) as unknown, described: true },
      ],
      attributes: [
        { name: "joined", fieldName: "joined", described: true },
        { name: "label", fieldName: "label", described: true },
        { name: "value", fieldName: "value", described: true },
      ],
      events: [{ name: "ocelle-segmented-choice-change", type: "CustomEvent<{ value: string }>", described: true }],
      slots: [{ name: "", described: true }],
      cssParts: [],
      cssProperties: [],
    });
  });

  it("declares ocelle-segment per contracts/elements.md: value (string, reflected) and disabled (boolean, reflected, default false), the default and icon slots, no event, part or CSS property, and no row state as surface (014 FR-055, phase 4)", async () => {
    const segment = await declared("dist/ocelle-segment.js");
    expect(segment, "ocelle-segment in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleSegment",
      tagName: "ocelle-segment",
      members: [
        { name: "disabled", type: "boolean", attribute: "disabled", reflects: true, default: "false", described: true },
        { name: "value", type: "string", attribute: "value", reflects: true, default: expect.any(String) as unknown, described: true },
      ],
      attributes: [
        { name: "disabled", fieldName: "disabled", described: true },
        { name: "value", fieldName: "value", described: true },
      ],
      events: [],
      slots: [
        { name: "", described: true },
        { name: "icon", described: true },
      ],
      cssParts: [],
      cssProperties: [],
    });
  });

  it("declares ocelle-copy-field per contracts/elements.md: value and status (strings, not reflected, default empty) and copyLabel (attribute copy-label, not reflected, default Copy), the request event with its { text } detail, no slot, the value and copy-control parts and no CSS property (014 FR-055, phase 5)", async () => {
    const field = await declared("dist/ocelle-copy-field.js", true);
    expect(field, "generated copy field declares both opt-in flags and retains its Copy event and parts (the generator now writes dist/ paths)").toEqual({
      name: "OcelleCopyField",
      tagName: "ocelle-copy-field",
      members: [
        { name: "compact", type: "boolean", attribute: "compact", reflects: expect.any(Boolean) as unknown, default: "false", described: true },
        { name: "copyLabel", type: "string", attribute: "copy-label", reflects: false, default: '"Copy"', described: true },
        { name: "grouped", type: "boolean", attribute: "grouped", reflects: expect.any(Boolean) as unknown, default: "false", described: true },
        { name: "status", type: "string", attribute: "status", reflects: false, default: '""', described: true },
        { name: "value", type: "string", attribute: "value", reflects: false, default: '""', described: true },
      ],
      attributes: [
        { name: "compact", fieldName: "compact", type: "boolean", default: "false", described: true },
        { name: "copy-label", fieldName: "copyLabel", type: "string", default: '"Copy"', described: true },
        { name: "grouped", fieldName: "grouped", type: "boolean", default: "false", described: true },
        { name: "status", fieldName: "status", type: "string", default: '""', described: true },
        { name: "value", fieldName: "value", type: "string", default: '""', described: true },
      ],
      events: [{ name: "ocelle-copy-field-request", type: "CustomEvent<{ text: string }>", described: true }],
      slots: [],
      cssParts: [
        { name: "copy-control", described: true },
        { name: "value", described: true },
      ],
      cssProperties: [],
    });
  });

  it('declares ocelle-notice with its tag name, class, tone, size and announce with the types and defaults of contracts/elements.md, all reflected, the slots heading and default, the parts heading and body, no event and no CSS property, and neither role nor hidden as an attribute (specs/010-feedback-forms FR-034; analysis I2)', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [notice] = modules.find((module) => module.path === "dist/ocelle-notice.js")?.declarations ?? [];
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(notice, "ocelle-notice in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleNotice", tagName: "ocelle-notice", customElement: true, events: [], cssProperties: [] });
    expect({ slots: described(notice?.slots), parts: described(notice?.cssParts) }).toEqual({
      slots: [
        { name: "heading", described: true },
        { name: "", described: true },
      ],
      parts: [
        { name: "heading", described: true },
        { name: "body", described: true },
      ],
    });
    const tones = '"info" | "success" | "warning" | "danger" | "neutral"';
    const sizes = '"regular" | "compact"';
    expect(described(notice?.members)).toEqual([
      { kind: "field", name: "tone", privacy: "public", type: { text: tones }, default: '"info"', attribute: "tone", reflects: true, described: true },
      { kind: "field", name: "size", privacy: "public", type: { text: sizes }, default: '"regular"', attribute: "size", reflects: true, described: true },
      { kind: "field", name: "announce", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "announce", reflects: true, described: true },
    ]);
    // The exact list: the observed standard attributes `role` and `hidden` are not declared (FR-034).
    expect(described(notice?.attributes)).toEqual([
      { name: "tone", fieldName: "tone", type: { text: tones }, default: '"info"', described: true },
      { name: "size", fieldName: "size", type: { text: sizes }, default: '"regular"', described: true },
      { name: "announce", fieldName: "announce", type: { text: "boolean" }, default: "false", described: true },
    ]);
  });

  it('declares ocelle-form-input with its tag name and class, the shared members of contracts/elements.md and its own, the value attribute without a field, the event ocelle-form-input-change with its detail type, the parts label, control, description and error, no slot and no CSS property, and no form, aria-*, role or hidden attribute (specs/010-feedback-forms FR-021, FR-029, FR-034; analysis G9, I15, I16, U6)', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [entry] = modules.find((module) => module.path === "dist/ocelle-form-input.js")?.declarations ?? [];
    const described = (value: unknown): boolean => typeof value === "string" && value !== "";
    const byName = (a: Json, b: Json): number => (String(a.name) < String(b.name) ? -1 : 1);
    const defined = (value: Json): Json => Object.fromEntries(Object.entries(value).filter(([, each]) => each !== undefined));
    const member = (each: Json): Json => {
      const type = each.type as { text?: string } | undefined;
      const returned = each.return as { type?: { text?: string } } | undefined;
      const parameters = each.parameters as { name: string; optional?: boolean; type?: { text?: string } }[] | undefined;
      return defined({
        kind: each.kind,
        name: each.name,
        type: type?.text,
        default: each.default,
        attribute: each.attribute,
        reflects: each.reflects,
        readonly: each.readonly,
        returns: returned?.type?.text,
        parameters: parameters?.map((parameter) => `${parameter.name}${parameter.optional === true ? "?" : ""}: ${String(parameter.type?.text)}`),
        inheritedFrom: each.inheritedFrom,
        described: described(each.description),
      });
    };
    const field = (name: string, type: string, value: string, attribute?: string, reflects?: boolean): Json => defined({ kind: "field", name, type, default: value, attribute, reflects, described: true });
    const getter = (name: string, type: string): Json => ({ kind: "field", name, type, readonly: true, described: true });
    // The members and attributes declared in src/form-control.ts are listed with inheritedFrom (operator round 3, O3-01; T041c).
    const from = { name: "FormControl", module: "dist/form-control.js" };
    const method = (name: string, returns: string, parameters?: string[]): Json => defined({ kind: "method", name, returns, parameters, described: true });
    const types = '"text" | "email" | "url" | "tel" | "search" | "password" | "number"';
    const optional = (name: string, attribute: string, type = "string | undefined"): Json => field(name, type, "undefined", attribute, true);
    const members = [
      ...[
        field("name", "string", '""', "name", true),
        field("label", "string", '""', "label", true),
        field("description", "string", '""', "description", true),
        field("error", "string", '""', "error", true),
        field("required", "boolean", "false", "required", true),
        field("disabled", "boolean", "false", "disabled", true),
        field("value", "string", '""'),
        getter("form", "HTMLFormElement | null"),
        getter("labels", "NodeList"),
        getter("validity", "ValidityState"),
        getter("validationMessage", "string"),
        getter("willValidate", "boolean"),
        method("checkValidity", "boolean"),
        method("reportValidity", "boolean"),
        method("focus", "void", ["options?: FocusOptions"]),
      ].map((each): Json => ({ ...each, inheritedFrom: from })),
      field("type", types, '"text"', "type", true),
      optional("placeholder", "placeholder"),
      optional("autocomplete", "autocomplete"),
      optional("inputMode", "inputmode"),
      optional("pattern", "pattern"),
      optional("min", "min"),
      optional("max", "max"),
      optional("step", "step"),
      optional("minLength", "minlength", "number | undefined"),
      optional("maxLength", "maxlength", "number | undefined"),
      field("readOnly", "boolean", "false", "readonly", true),
    ];
    const attribute = (each: Json): Json => defined({ name: each.name, fieldName: each.fieldName, type: (each.type as { text?: string } | undefined)?.text, default: each.default, inheritedFrom: each.inheritedFrom, described: described(each.description) });
    const attributes = [
      ...members.filter((each) => each.attribute !== undefined).map((each) => defined({ name: each.attribute, fieldName: each.name, type: each.type, default: each.default, inheritedFrom: each.inheritedFrom, described: true })),
      { name: "value", type: "string", default: '""', described: true },
    ];
    const valueAttribute = ((entry?.attributes ?? []) as Json[]).find((each) => each.name === "value");
    expect(entry).toMatchObject({ kind: "class", name: "OcelleFormInput", tagName: "ocelle-form-input", customElement: true, slots: [], cssProperties: [], superclass: { name: "FormControl", module: "dist/form-control.js" } });
    expect({
      members: ((entry?.members ?? []) as Json[]).map(member).sort(byName),
      attributes: ((entry?.attributes ?? []) as Json[]).map(attribute).sort(byName),
      valueDescription: String(valueAttribute?.description).includes("default value") && String(valueAttribute?.description).includes("reset"),
      events: ((entry?.events ?? []) as Json[]).map((event) => ({ name: event.name, type: (event.type as { text?: string } | undefined)?.text, described: described(event.description) })),
      parts: ((entry?.cssParts ?? []) as Json[]).map((part) => ({ name: part.name, described: described(part.description) })),
    }).toEqual({
      members: [...members].sort(byName),
      attributes: [...attributes].sort(byName),
      valueDescription: true,
      events: [{ name: "ocelle-form-input-change", type: "CustomEvent<{ value: string }>", described: true }],
      parts: ["label", "control", "description", "error"].map((name) => ({ name, described: true })),
    });
  });

  it("declares the textarea's change event and read-only property in the manifest", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [entry] = modules.find((module) => module.path === "dist/ocelle-form-textarea.js")?.declarations ?? [];
    expect(entry?.events, "the textarea declares the committed-change event (the generator now writes dist/ paths)").toEqual([
      expect.objectContaining({ name: "ocelle-form-textarea-change", type: { text: "CustomEvent<{ value: string }>" } }),
    ]);
    expect(entry?.attributes).toContainEqual(expect.objectContaining({ name: "readonly", fieldName: "readOnly" }));
    expect(entry?.cssParts).toEqual([
      expect.objectContaining({ name: "label" }),
      expect.objectContaining({ name: "control" }),
      expect.objectContaining({ name: "description" }),
      expect.objectContaining({ name: "error" }),
    ]);
  });

  it('declares ocelle-form-select with its tag name and class, the shared members of contracts/elements.md (value a property with no attribute), none of the input\'s own members, the event ocelle-form-select-change with its detail type, the parts label, control, description and error, no slot and no CSS property, and no value, form, aria-*, role or hidden attribute (specs/010-feedback-forms FR-021, FR-034; analysis G9, I15, I16)', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [entry] = modules.find((module) => module.path === "dist/ocelle-form-select.js")?.declarations ?? [];
    const described = (value: unknown): boolean => typeof value === "string" && value !== "";
    const byName = (a: Json, b: Json): number => (String(a.name) < String(b.name) ? -1 : 1);
    const defined = (value: Json): Json => Object.fromEntries(Object.entries(value).filter(([, each]) => each !== undefined));
    const member = (each: Json): Json => {
      const type = each.type as { text?: string } | undefined;
      const returned = each.return as { type?: { text?: string } } | undefined;
      const parameters = each.parameters as { name: string; optional?: boolean; type?: { text?: string } }[] | undefined;
      return defined({
        kind: each.kind,
        name: each.name,
        type: type?.text,
        default: each.default,
        attribute: each.attribute,
        reflects: each.reflects,
        readonly: each.readonly,
        returns: returned?.type?.text,
        parameters: parameters?.map((parameter) => `${parameter.name}${parameter.optional === true ? "?" : ""}: ${String(parameter.type?.text)}`),
        inheritedFrom: each.inheritedFrom,
        described: described(each.description),
      });
    };
    const field = (name: string, type: string, value: string, attribute?: string, reflects?: boolean): Json => defined({ kind: "field", name, type, default: value, attribute, reflects, described: true });
    const getter = (name: string, type: string): Json => ({ kind: "field", name, type, readonly: true, described: true });
    // The members and attributes declared in src/form-control.ts are listed with inheritedFrom (operator round 3, O3-01; T041c).
    const from = { name: "FormControl", module: "dist/form-control.js" };
    const method = (name: string, returns: string, parameters?: string[]): Json => defined({ kind: "method", name, returns, parameters, described: true });
    // The shared members only: none of the input's own (type and the pass-through properties).
    const members = [
      ...[
        field("name", "string", '""', "name", true),
        field("label", "string", '""', "label", true),
        field("description", "string", '""', "description", true),
        field("error", "string", '""', "error", true),
        field("required", "boolean", "false", "required", true),
        field("disabled", "boolean", "false", "disabled", true),
        field("value", "string", '""'),
        getter("form", "HTMLFormElement | null"),
        getter("labels", "NodeList"),
        getter("validity", "ValidityState"),
        getter("validationMessage", "string"),
        getter("willValidate", "boolean"),
        method("checkValidity", "boolean"),
        method("reportValidity", "boolean"),
        method("focus", "void", ["options?: FocusOptions"]),
      ].map((each): Json => ({ ...each, inheritedFrom: from })),
    ];
    const attribute = (each: Json): Json => defined({ name: each.name, fieldName: each.fieldName, type: (each.type as { text?: string } | undefined)?.text, default: each.default, inheritedFrom: each.inheritedFrom, described: described(each.description) });
    // Exactly the reflected shared attributes: no value (a host value attribute is ignored), form, aria-*, role or hidden.
    const attributes = members.filter((each) => each.attribute !== undefined).map((each) => defined({ name: each.attribute, fieldName: each.name, type: each.type, default: each.default, inheritedFrom: each.inheritedFrom, described: true }));
    expect(entry).toMatchObject({ kind: "class", name: "OcelleFormSelect", tagName: "ocelle-form-select", customElement: true, superclass: { name: "FormControl", module: "dist/form-control.js" } });
    expect({
      described: described(entry?.description),
      members: ((entry?.members ?? []) as Json[]).map(member).sort(byName),
      attributes: ((entry?.attributes ?? []) as Json[]).map(attribute).sort(byName),
      events: ((entry?.events ?? []) as Json[]).map((event) => ({ name: event.name, type: (event.type as { text?: string } | undefined)?.text, described: described(event.description) })),
      parts: ((entry?.cssParts ?? []) as Json[]).map((part) => ({ name: part.name, described: described(part.description) })),
      slots: entry?.slots,
      cssProperties: entry?.cssProperties,
    }).toEqual({
      described: true,
      members: [...members].sort(byName),
      attributes: [...attributes].sort(byName),
      events: [{ name: "ocelle-form-select-change", type: "CustomEvent<{ value: string }>", described: true }],
      parts: ["label", "control", "description", "error"].map((name) => ({ name, described: true })),
      slots: [],
      cssProperties: [],
    });
  });

  it("declares ocelle-link per contracts/elements.md: href (string, reflected, default undefined) and label (string, not reflected, default undefined), the cancelable activate event with its { href } detail, the default slot, the anchor part and no CSS property (014 FR-055, phase 6)", async () => {
    const link = await declared("dist/ocelle-link.js");
    expect(link, "ocelle-link in the generated manifest, which now writes dist/ paths").toEqual({
      name: "OcelleLink",
      tagName: "ocelle-link",
      members: [
        { name: "href", type: "string | undefined", attribute: "href", reflects: true, default: "undefined", described: true },
        { name: "label", type: "string | undefined", attribute: "label", reflects: false, default: "undefined", described: true },
      ],
      attributes: [
        { name: "href", fieldName: "href", described: true },
        { name: "label", fieldName: "label", described: true },
      ],
      events: [{ name: "ocelle-link-activate", type: "CustomEvent<{ href: string | null }>", described: true }],
      slots: [{ name: "", described: true }],
      cssParts: [{ name: "anchor", described: true }],
      cssProperties: [],
    });
  });

  it('declares ocelle-button with its tag name, class, variant, size, flush, ground (with "chrome"), label, disabled and busy, the click() method, the default and icon slots, the part control and the event ocelle-button-activate with its detail type, each described (012 FR-009, FR-053; contracts/elements-package.md § ocelle-button)', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [button] = modules.find((module) => module.path === "dist/ocelle-button.js")?.declarations ?? [];
    expect(button, "ocelle-button in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleButton", tagName: "ocelle-button", customElement: true, cssProperties: [] });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const variant = '"primary" | "secondary" | "quiet" | undefined';
    const size = '"default" | "compact" | undefined';
    const ground = '"accent-low" | "inset" | "hover-bg" | "state" | "chrome" | undefined';
    expect(described(button?.members), "public button properties including reflected initials").toEqual([
      { kind: "field", name: "variant", privacy: "public", type: { text: variant }, default: "undefined", attribute: "variant", reflects: true, described: true },
      { kind: "field", name: "size", privacy: "public", type: { text: size }, default: "undefined", attribute: "size", reflects: true, described: true },
      { kind: "field", name: "flush", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "flush", reflects: true, described: true },
      { kind: "field", name: "ground", privacy: "public", type: { text: ground }, default: "undefined", attribute: "ground", reflects: true, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
      { kind: "field", name: "disabled", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "disabled", reflects: true, described: true },
      { kind: "field", name: "initials", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "initials", reflects: true, described: true },
      // 012 phase 4 (tasks.md T043, T048; FR-015): busy.
      { kind: "field", name: "busy", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "busy", reflects: true, described: true },
      // 012 phase 3 (tasks.md T033, T037): the link properties.
      ...["href", "target", "rel", "download"].map((name) => ({ kind: "field", name, privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: name, reflects: true, described: true })),
      { kind: "method", name: "click", return: { type: { text: "void" } }, described: true },
    ]);
    expect(described(button?.attributes)).toEqual([
      // 012 phase 3 (FR-053; research.md R-15; tasks.md T033): the moved attributes and `title`, then their mirrors, each
      // declared with `@attr` and a description, before the properties' attributes.
      ...moved.map((name) => ({ name, type: { text: "string" }, described: true })),
      ...moved.map((name) => ({ name: `data-ocelle-moved-${name}`, type: { text: "string" }, described: true })),
      { name: "variant", fieldName: "variant", type: { text: variant }, default: "undefined", described: true },
      { name: "size", fieldName: "size", type: { text: size }, default: "undefined", described: true },
      { name: "flush", fieldName: "flush", type: { text: "boolean" }, default: "false", described: true },
      { name: "ground", fieldName: "ground", type: { text: ground }, default: "undefined", described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "disabled", fieldName: "disabled", type: { text: "boolean" }, default: "false", described: true },
      { name: "initials", fieldName: "initials", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "busy", fieldName: "busy", type: { text: "boolean" }, default: "false", described: true },
      ...["href", "target", "rel", "download"].map((name) => ({ name, fieldName: name, type: { text: "string | undefined" }, default: "undefined", described: true })),
    ]);
    expect(described(button?.cssStates)).toEqual([
      { name: "expanded", described: true },
      { name: "pressed", described: true },
      { name: "current", described: true },
    ]);
    expect(described(button?.slots)).toEqual([
      { name: "", described: true },
      { name: "icon", described: true },
    ]);
    expect(described(button?.cssParts)).toEqual([{ name: "control", described: true }]);
    expect(described(button?.events)).toEqual([{ name: "ocelle-button-activate", type: { text: "CustomEvent<Record<string, never>>" }, described: true }]);
  });

  it("gives ocelle-button no attribute named type, name, value or form, beside its variant attribute (012 FR-022)", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [button] = modules.find((module) => module.path === "dist/ocelle-button.js")?.declarations ?? [];
    const names = ((button?.attributes ?? []) as Record<string, unknown>[]).map((attribute) => attribute.name);
    const members = ((button?.members ?? []) as Record<string, unknown>[]).map((member) => member.name);
    expect({ variant: names.includes("variant"), form: names.filter((name) => ["type", "name", "value", "form"].includes(String(name))), formMembers: members.filter((name) => ["type", "name", "value", "form"].includes(String(name))) }, "the generator now writes dist/ paths").toEqual({
      variant: true,
      form: [],
      formMembers: [],
    });
  });

  // 012 phase 5 (tasks.md T053; FR-030, FR-053; contracts/elements-package.md § ocelle-action-row): the row's
  // properties (with phase 6's current and unavailable, tasks.md T062), the moved attributes and their mirrors, the
  // slots, parts and the event with its detail type, each described.
  it("declares the full Action Row API, including record layout, reflected unread text and the plain trailing-text slot", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [row] = modules.find((module) => module.path === "dist/ocelle-action-row.js")?.declarations ?? [];
    expect(row, "the generator now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleActionRow", tagName: "ocelle-action-row", customElement: true, cssProperties: [] });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const text = "string | undefined";
    const layout = '"row" | "card" | "record" | undefined';
    const presentation = '"default" | "flush" | undefined';
    const ground = '"accent-low" | "inset" | "hover-bg" | "state" | "chrome" | undefined';
    const rowMoved = ["aria-label", "aria-labelledby", "aria-describedby", "title"];
    expect(described(row?.members)).toEqual([
      { kind: "field", name: "rowId", privacy: "public", type: { text }, default: "undefined", attribute: "row-id", reflects: true, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text }, default: "undefined", attribute: "label", described: true },
      { kind: "field", name: "layout", privacy: "public", type: { text: layout }, default: "undefined", attribute: "layout", reflects: true, described: true },
      { kind: "field", name: "presentation", privacy: "public", type: { text: presentation }, default: "undefined", attribute: "presentation", reflects: true, described: true },
      { kind: "field", name: "ground", privacy: "public", type: { text: ground }, default: "undefined", attribute: "ground", reflects: true, described: true },
      ...["href", "target", "rel"].map((name) => ({ kind: "field", name, privacy: "public", type: { text }, default: "undefined", attribute: name, reflects: true, described: true })),
      { kind: "field", name: "current", privacy: "public", type: { text: '"page" | "true" | undefined' }, default: "undefined", attribute: "current", reflects: true, described: true },
      { kind: "field", name: "unreadLabel", privacy: "public", type: { text }, default: "undefined", attribute: "unread-label", reflects: true, described: true },
      { kind: "field", name: "unavailable", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "unavailable", reflects: true, described: true },
      { kind: "field", name: "busy", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "busy", reflects: true, described: true },
      { kind: "method", name: "click", return: { type: { text: "void" } }, described: true },
    ]);
    expect(described(row?.attributes)).toEqual([
      ...rowMoved.map((name) => ({ name, type: { text: "string" }, described: true })),
      ...rowMoved.map((name) => ({ name: `data-ocelle-moved-${name}`, type: { text: "string" }, described: true })),
      { name: "row-id", fieldName: "rowId", type: { text }, default: "undefined", described: true },
      { name: "label", fieldName: "label", type: { text }, default: "undefined", described: true },
      { name: "layout", fieldName: "layout", type: { text: layout }, default: "undefined", described: true },
      { name: "presentation", fieldName: "presentation", type: { text: presentation }, default: "undefined", described: true },
      { name: "ground", fieldName: "ground", type: { text: ground }, default: "undefined", described: true },
      ...["href", "target", "rel"].map((name) => ({ name, fieldName: name, type: { text }, default: "undefined", described: true })),
      { name: "current", fieldName: "current", type: { text: '"page" | "true" | undefined' }, default: "undefined", described: true },
      { name: "unread-label", fieldName: "unreadLabel", type: { text }, default: "undefined", described: true },
      { name: "unavailable", fieldName: "unavailable", type: { text: "boolean" }, default: "false", described: true },
      { name: "busy", fieldName: "busy", type: { text: "boolean" }, default: "false", described: true },
    ]);
    expect(described(row?.slots)).toEqual(["", "icon", "description", "tags", "trailing", "trailing-text"].map((name) => ({ name, described: true })));
    expect(described(row?.cssParts)).toEqual(["control", "title", "description", "tags"].map((name) => ({ name, described: true })));
    expect(described(row?.events)).toEqual([{ name: "ocelle-action-row-activate", type: { text: "CustomEvent<{ rowId: string }>" }, described: true }]);
  });

  // Plan decisions 30 and 32 (phase 5 review R1-01; tasks.md T062, T064a): the part `control` is described as the
  // row's icon-and-title control, not its surface, and the button's `pressed` state as button mode only.
  it("describes the row's part control as its icon-and-title control, not its surface, and the button's pressed state as button mode only (plan decisions 30, 32)", async () => {
    const manifest = await generate(repo);
    const declarations = (manifest.modules as { declarations: Record<string, unknown>[] }[]).flatMap((module) => module.declarations);
    const row = declarations.find((declaration) => declaration.tagName === "ocelle-action-row");
    const button = declarations.find((declaration) => declaration.tagName === "ocelle-button");
    const parts = (row?.cssParts ?? []) as { name: string; description: string }[];
    const states = (button?.cssStates ?? []) as { name: string; description: string }[];
    expect({ control: parts.find((part) => part.name === "control")?.description, pressed: states.find((state) => state.name === "pressed")?.description }).toEqual({
      control: "The row's icon-and-title control: the inner `<button>`, or the inner `<a>` in link mode. It is not the row's surface: the description, tags and trailing content are beside it, and `::part(control)` styles do not reach the row's surface or border.",
      pressed: 'While the moved `aria-pressed` is `"true"`, in button mode only: a link has no pressed state.',
    });
  });

  it("declares ocelle-scroller with its tag name, class, label (string | undefined, not reflected, described), one default slot, described, and no event, part or CSS property (009 contracts/elements.md, T018)", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [scroller] = modules.find((module) => module.path === "dist/ocelle-scroller.js")?.declarations ?? [];
    expect(scroller, "ocelle-scroller in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleScroller", tagName: "ocelle-scroller", customElement: true, events: [], cssParts: [], cssProperties: [] });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(described(scroller?.members)).toEqual([{ kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true }]);
    expect(described(scroller?.attributes)).toEqual([{ name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true }]);
    expect(described(scroller?.slots)).toEqual([{ name: "", described: true }]);
  });

  it("declares ocelle-workflow-board with its tag name, class, label (string | undefined, not reflected, described), one default slot, described, and no event, part or CSS property (009 contracts/elements.md, T035)", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [board] = modules.find((module) => module.path === "dist/ocelle-workflow-board.js")?.declarations ?? [];
    expect(board, "ocelle-workflow-board in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleWorkflowBoard", tagName: "ocelle-workflow-board", customElement: true, events: [], cssParts: [], cssProperties: [] });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(described(board?.members)).toEqual([{ kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true }]);
    expect(described(board?.attributes)).toEqual([{ name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true }]);
    expect(described(board?.slots)).toEqual([{ name: "", described: true }]);
  });

  it('declares ocelle-workflow-lane with its tag name, class, label (string | undefined), count (number | undefined), count-label / countLabel (string | undefined), not reflected, and variant ("flat" | undefined), reflected, each described with the default undefined, one default slot, described, and no event, part or CSS property (009 contracts/elements.md, T035)', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [lane] = modules.find((module) => module.path === "dist/ocelle-workflow-lane.js")?.declarations ?? [];
    expect(lane, "ocelle-workflow-lane in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleWorkflowLane", tagName: "ocelle-workflow-lane", customElement: true, events: [], cssParts: [], cssProperties: [] });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(described(lane?.members)).toEqual([
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
      { kind: "field", name: "count", privacy: "public", type: { text: "number | undefined" }, default: "undefined", attribute: "count", described: true },
      { kind: "field", name: "countLabel", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "count-label", described: true },
      { kind: "field", name: "variant", privacy: "public", type: { text: '"flat" | undefined' }, default: "undefined", attribute: "variant", reflects: true, described: true },
    ]);
    expect(described(lane?.attributes)).toEqual([
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "count", fieldName: "count", type: { text: "number | undefined" }, default: "undefined", described: true },
      { name: "count-label", fieldName: "countLabel", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "variant", fieldName: "variant", type: { text: '"flat" | undefined' }, default: "undefined", described: true },
    ]);
    expect(described(lane?.slots)).toEqual([{ name: "", described: true }]);
  });

  it("declares ocelle-list-detail with its tag name, class, collapse-below / collapseBelow and inspector-below / inspectorBelow (string | undefined, not reflected, default undefined), narrow and detail-open / detailOpen (boolean, reflected, default false), the method remeasure(): void, each described, the list, default and inspector slots, described, and no event, part or CSS property (009 contracts/elements.md, FR-025, FR-030, T051)", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [listDetail] = modules.find((module) => module.path === "dist/ocelle-list-detail.js")?.declarations ?? [];
    expect(listDetail, "ocelle-list-detail in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleListDetail", tagName: "ocelle-list-detail", customElement: true, events: [], cssParts: [], cssProperties: [] });
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect(described(listDetail?.members)).toEqual([
      { kind: "field", name: "collapseBelow", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "collapse-below", described: true },
      { kind: "field", name: "inspectorBelow", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "inspector-below", described: true },
      { kind: "field", name: "narrow", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "narrow", reflects: true, described: true },
      { kind: "field", name: "detailOpen", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "detail-open", reflects: true, described: true },
      { kind: "method", name: "remeasure", privacy: "public", return: { type: { text: "void" } }, described: true },
    ]);
    expect(described(listDetail?.attributes)).toEqual([
      { name: "collapse-below", fieldName: "collapseBelow", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "inspector-below", fieldName: "inspectorBelow", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "narrow", fieldName: "narrow", type: { text: "boolean" }, default: "false", described: true },
      { name: "detail-open", fieldName: "detailOpen", type: { text: "boolean" }, default: "false", described: true },
    ]);
    expect(described(listDetail?.slots)).toEqual([
      { name: "list", described: true },
      { name: "", described: true },
      { name: "inspector", described: true },
    ]);
  });

  // 008 tasks.md T018 (FR-045, SC-003; research.md R-01, operator decision "analyse, then drop it", 2026-11-14): the
  // dialog's entry lists the members it inherits from the overlays' internal base with inheritedFrom, its own JSDoc
  // lists exactly, every member described; the published manifest holds no internal base.
  it("declares ocelle-dialog with open (reflected, default false), label and closeLabel / close-label (default \"Close\") inherited from OcelleOverlay, its two events with their detail types, two slots, five parts and one CSS property, each described", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [dialog] = modules.find((module) => module.path === "dist/ocelle-dialog.js")?.declarations ?? [];
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const from = { name: "OcelleOverlay", module: "dist/overlay.js" };
    expect({ kind: dialog?.kind, name: dialog?.name, tagName: dialog?.tagName, customElement: dialog?.customElement }, "ocelle-dialog in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleDialog", tagName: "ocelle-dialog", customElement: true });
    expect(described(dialog?.members)).toEqual([
      { kind: "field", name: "open", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "open", reflects: true, inheritedFrom: from, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", inheritedFrom: from, described: true },
      { kind: "field", name: "closeLabel", privacy: "public", type: { text: "string" }, default: '"Close"', attribute: "close-label", inheritedFrom: from, described: true },
    ]);
    expect(described(dialog?.attributes)).toEqual([
      { name: "open", fieldName: "open", type: { text: "boolean" }, default: "false", inheritedFrom: from, described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", inheritedFrom: from, described: true },
      { name: "close-label", fieldName: "closeLabel", type: { text: "string" }, default: '"Close"', inheritedFrom: from, described: true },
    ]);
    expect(described(dialog?.events)).toEqual([
      { name: "ocelle-dialog-close-request", type: { text: 'CustomEvent<{ reason: "escape" | "close-button" }>' }, described: true },
      { name: "ocelle-dialog-close", type: { text: 'CustomEvent<{ reason: "escape" | "close-button" | "host" }>' }, described: true },
    ]);
    expect(described(dialog?.slots)).toEqual([
      { name: "", described: true },
      { name: "footer", described: true },
    ]);
    expect(described(dialog?.cssParts)).toEqual(["panel", "heading", "body", "footer", "close-button"].map((name) => ({ name, described: true })));
    expect(described(dialog?.cssProperties)).toEqual([{ name: "--ocelle-dialog-inline-size", described: true }]);
  });

  // 008 tasks.md T032 (FR-045, SC-003; research.md R-01): the drawer's entry lists its own side, ground and
  // headingHidden, then the members it inherits from the overlays' internal base with inheritedFrom, as T018 asserts for
  // the dialog; its JSDoc lists exactly, with the reason backdrop; no CSS property (no --ocelle-dialog-inline-size).
  it('declares ocelle-drawer with side ("start" | "end", default "start"), ground ("sheet" | "chrome", default "sheet") and headingHidden / heading-hidden (default false), reflected, then open, label and closeLabel inherited from OcelleOverlay, its two events with their detail types, two slots, five parts and no CSS property, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [drawer] = modules.find((module) => module.path === "dist/ocelle-drawer.js")?.declarations ?? [];
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const from = { name: "OcelleOverlay", module: "dist/overlay.js" };
    expect({ kind: drawer?.kind, name: drawer?.name, tagName: drawer?.tagName, customElement: drawer?.customElement }, "ocelle-drawer in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleDrawer", tagName: "ocelle-drawer", customElement: true });
    expect(described(drawer?.members)).toEqual([
      { kind: "field", name: "side", privacy: "public", type: { text: '"start" | "end"' }, default: '"start"', attribute: "side", reflects: true, described: true },
      { kind: "field", name: "ground", privacy: "public", type: { text: '"sheet" | "chrome"' }, default: '"sheet"', attribute: "ground", reflects: true, described: true },
      { kind: "field", name: "headingHidden", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "heading-hidden", reflects: true, described: true },
      { kind: "field", name: "open", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "open", reflects: true, inheritedFrom: from, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", inheritedFrom: from, described: true },
      { kind: "field", name: "closeLabel", privacy: "public", type: { text: "string" }, default: '"Close"', attribute: "close-label", inheritedFrom: from, described: true },
    ]);
    expect(described(drawer?.attributes)).toEqual([
      { name: "side", fieldName: "side", type: { text: '"start" | "end"' }, default: '"start"', described: true },
      { name: "ground", fieldName: "ground", type: { text: '"sheet" | "chrome"' }, default: '"sheet"', described: true },
      { name: "heading-hidden", fieldName: "headingHidden", type: { text: "boolean" }, default: "false", described: true },
      { name: "open", fieldName: "open", type: { text: "boolean" }, default: "false", inheritedFrom: from, described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", inheritedFrom: from, described: true },
      { name: "close-label", fieldName: "closeLabel", type: { text: "string" }, default: '"Close"', inheritedFrom: from, described: true },
    ]);
    expect(described(drawer?.events)).toEqual([
      { name: "ocelle-drawer-close-request", type: { text: 'CustomEvent<{ reason: "escape" | "close-button" | "backdrop" }>' }, described: true },
      { name: "ocelle-drawer-close", type: { text: 'CustomEvent<{ reason: "escape" | "close-button" | "backdrop" | "host" }>' }, described: true },
    ]);
    expect(described(drawer?.slots)).toEqual([
      { name: "", described: true },
      { name: "footer", described: true },
    ]);
    expect(described(drawer?.cssParts)).toEqual(["panel", "heading", "body", "footer", "close-button"].map((name) => ({ name, described: true })));
    expect(described(drawer?.cssProperties)).toEqual([]);
  });

  // 008 tasks.md T043 (FR-030, FR-045, SC-003; data-model.md § ocelle-tooltip): the tooltip's entry lists text,
  // placement (reflected), disabled (reflected) and describes (reflected) with their types and defaults, the default
  // slot and the description slot, the part bubble, and an empty events list (the tooltip dispatches none); no CSS
  // property and nothing inherited.
  it('declares ocelle-tooltip with text (default ""), placement ("top" | "bottom" | "start" | "end", default "top", reflected), disabled (default false, reflected) and describes (default false, reflected), the default and description slots, the part bubble, no event and no CSS property, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [tooltip] = modules.find((module) => module.path === "dist/ocelle-tooltip.js")?.declarations ?? [];
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const placement = { text: '"top" | "bottom" | "start" | "end"' };
    expect({ kind: tooltip?.kind, name: tooltip?.name, tagName: tooltip?.tagName, customElement: tooltip?.customElement }, "ocelle-tooltip in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleTooltip", tagName: "ocelle-tooltip", customElement: true });
    expect(described(tooltip?.members)).toEqual([
      { kind: "field", name: "text", privacy: "public", type: { text: "string" }, default: '""', attribute: "text", described: true },
      { kind: "field", name: "placement", privacy: "public", type: placement, default: '"top"', attribute: "placement", reflects: true, described: true },
      { kind: "field", name: "disabled", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "disabled", reflects: true, described: true },
      { kind: "field", name: "describes", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "describes", reflects: true, described: true },
    ]);
    expect(described(tooltip?.attributes)).toEqual([
      { name: "text", fieldName: "text", type: { text: "string" }, default: '""', described: true },
      { name: "placement", fieldName: "placement", type: placement, default: '"top"', described: true },
      { name: "disabled", fieldName: "disabled", type: { text: "boolean" }, default: "false", described: true },
      { name: "describes", fieldName: "describes", type: { text: "boolean" }, default: "false", described: true },
    ]);
    expect({ events: tooltip?.events, cssProperties: tooltip?.cssProperties }).toEqual({ events: [], cssProperties: [] });
    expect(described(tooltip?.slots)).toEqual([
      { name: "", described: true },
      { name: "description", described: true },
    ]);
    expect(described(tooltip?.cssParts)).toEqual([{ name: "bubble", described: true }]);
  });

  it("publishes no overlay module (src/overlay.ts, shipped as dist/overlay.js) and no OcelleOverlay declaration, in generate(root)'s output and in the committed custom-elements.json", async () => {
    const committed = JSON.parse(readFileSync(join(repo, "packages/elements/custom-elements.json"), "utf8")) as Json;
    const internal = (manifest: Json): unknown => {
      const modules = (manifest.modules ?? []) as Json[];
      return {
        modules: modules.map((module) => module.path).filter((path) => /(^|\/)overlay\.(ts|js)$/.test(String(path))),
        declarations: modules.flatMap((module) => ((module.declarations ?? []) as Json[]).map((each) => each.name)).filter((name) => name === "OcelleOverlay"),
        dialog: modules.some((module) => module.path === "dist/ocelle-dialog.js"),
        drawer: modules.some((module) => module.path === "dist/ocelle-drawer.js"),
        tooltip: modules.some((module) => module.path === "dist/ocelle-tooltip.js"),
      };
    };
    expect({ generated: internal(await generate(repo)), committed: internal(committed) }, "no overlay module is published (the generator now writes dist/ paths)").toEqual({
      generated: { modules: [], declarations: [], dialog: true, drawer: true, tooltip: true },
      committed: { modules: [], declarations: [], dialog: true, drawer: true, tooltip: true },
    });
  });

  // 011 (FR-006, FR-007, FR-034; contracts/elements-package.md § Elements; T015): the section header and the card, each
  // with its reflected variant properties, typed and defaulting to not set, its slots, and empty event, part and CSS
  // property lists.
  const described = (list: unknown): Record<string, unknown>[] =>
    ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));

  it('declares ocelle-section-header with its tag name and class, size ("regular" | "compact" | undefined) and variant ("default" | "eyebrow" | undefined), reflected, each with the default undefined, the slots heading, eyebrow, description and actions, and no event, part or CSS property (FR-034)', async () => {
    const modules = (await generate(repo)).modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [header] = modules.find((module) => module.path === "dist/ocelle-section-header.js")?.declarations ?? [];
    expect(header, "ocelle-section-header in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleSectionHeader", tagName: "ocelle-section-header", customElement: true, events: [], cssParts: [], cssProperties: [] });
    expect(described(header?.members)).toEqual([
      { kind: "field", name: "size", privacy: "public", type: { text: '"regular" | "compact" | undefined' }, default: "undefined", attribute: "size", reflects: true, described: true },
      { kind: "field", name: "variant", privacy: "public", type: { text: '"default" | "eyebrow" | undefined' }, default: "undefined", attribute: "variant", reflects: true, described: true },
    ]);
    expect(described(header?.attributes)).toEqual([
      { name: "size", fieldName: "size", type: { text: '"regular" | "compact" | undefined' }, default: "undefined", described: true },
      { name: "variant", fieldName: "variant", type: { text: '"default" | "eyebrow" | undefined' }, default: "undefined", described: true },
    ]);
    expect(described(header?.slots)).toEqual(["heading", "eyebrow", "description", "actions"].map((name) => ({ name, described: true })));
  });

  it('declares ocelle-page-header with its tag name and class, size ("regular" | "compact" | undefined), reflected, with the default undefined, the slots heading, eyebrow, description and actions, and no event, part or CSS property (011 FR-019, FR-034; T027)', async () => {
    const modules = (await generate(repo)).modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [header] = modules.find((module) => module.path === "dist/ocelle-page-header.js")?.declarations ?? [];
    expect(header, "ocelle-page-header in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcellePageHeader", tagName: "ocelle-page-header", customElement: true, events: [], cssParts: [], cssProperties: [] });
    expect(described(header?.members)).toEqual([
      { kind: "field", name: "size", privacy: "public", type: { text: '"regular" | "compact" | undefined' }, default: "undefined", attribute: "size", reflects: true, described: true },
    ]);
    expect(described(header?.attributes)).toEqual([{ name: "size", fieldName: "size", type: { text: '"regular" | "compact" | undefined' }, default: "undefined", described: true }]);
    expect(described(header?.slots)).toEqual(["heading", "eyebrow", "description", "actions"].map((name) => ({ name, described: true })));
  });

  it('declares ocelle-card with its tag name and class, density ("regular" | "compact" | undefined) and inset (boolean | undefined), reflected, each with the default undefined, the slots header and the default slot, and no event, part or CSS property (FR-034)', async () => {
    const modules = (await generate(repo)).modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [card] = modules.find((module) => module.path === "dist/ocelle-card.js")?.declarations ?? [];
    expect(card, "ocelle-card in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleCard", tagName: "ocelle-card", customElement: true, events: [], cssParts: [], cssProperties: [] });
    expect(described(card?.members)).toEqual([
      { kind: "field", name: "density", privacy: "public", type: { text: '"regular" | "compact" | undefined' }, default: "undefined", attribute: "density", reflects: true, described: true },
      { kind: "field", name: "inset", privacy: "public", type: { text: "boolean | undefined" }, default: "undefined", attribute: "inset", reflects: true, described: true },
    ]);
    expect(described(card?.attributes)).toEqual([
      { name: "density", fieldName: "density", type: { text: '"regular" | "compact" | undefined' }, default: "undefined", described: true },
      { name: "inset", fieldName: "inset", type: { text: "boolean | undefined" }, default: "undefined", described: true },
    ]);
    expect(described(card?.slots)).toEqual([
      { name: "header", described: true },
      { name: "", described: true },
    ]);
  });

  it("declares ocelle-context-sidebar with its tag name and class, label (string | undefined), not reflected, with the default undefined, the slots head, the default slot and footer, no event, part or CSS property, and no member for its internals key (011 FR-020, FR-021, FR-034; research.md R-11; T034)", async () => {
    const modules = (await generate(repo)).modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [sidebar] = modules.find((module) => module.path === "dist/ocelle-context-sidebar.js")?.declarations ?? [];
    expect(sidebar, "ocelle-context-sidebar in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcelleContextSidebar", tagName: "ocelle-context-sidebar", customElement: true, events: [], cssParts: [], cssProperties: [] });
    const members = described(sidebar?.members);
    expect({
      members,
      internals: members.filter((member) => JSON.stringify(member).toLowerCase().includes("internals")),
    }).toEqual({
      members: [{ kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true }],
      internals: [],
    });
    expect(described(sidebar?.attributes)).toEqual([{ name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true }]);
    expect(described(sidebar?.slots)).toEqual(["head", "", "footer"].map((name) => ({ name, described: true })));
  });

  it("declares ocelle-personal-rail with its public fields and slots, including the reflected divider-at-end attribute, and no event, part, CSS property or internals key (011 FR-024 to FR-026, FR-034; 038 FR-004)", async () => {
    const modules = (await generate(repo)).modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [rail] = modules.find((module) => module.path === "dist/ocelle-personal-rail.js")?.declarations ?? [];
    expect(rail, "ocelle-personal-rail in the generated manifest, which now writes dist/ paths").toMatchObject({ kind: "class", name: "OcellePersonalRail", tagName: "ocelle-personal-rail", customElement: true, events: [], cssParts: [], cssProperties: [] });
    const members = described(rail?.members);
    expect({
      members,
      internals: members.filter((member) => JSON.stringify(member).toLowerCase().includes("internals")),
    }).toEqual({
      members: [
        { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
        { kind: "field", name: "orientation", privacy: "public", type: { text: '"vertical" | "horizontal" | undefined' }, default: "undefined", attribute: "orientation", reflects: true, described: true },
        { kind: "field", name: "dividerAtEnd", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "divider-at-end", reflects: true, described: true },
      ],
      internals: [],
    });
    expect(described(rail?.attributes)).toEqual([
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "orientation", fieldName: "orientation", type: { text: '"vertical" | "horizontal" | undefined' }, default: "undefined", described: true },
      { name: "divider-at-end", fieldName: "dividerAtEnd", type: { text: "boolean" }, default: "false", described: true },
    ]);
    expect(described(rail?.slots)).toEqual(["", "bottom"].map((name) => ({ name, described: true })));
  });

  // 013 (T017; contracts/elements.md § `ocelle-facts`, § `ocelle-fact`): every list stated, every member described.
  it('declares ocelle-facts with density ("compact" | undefined) and layout ("columns" | "stacked" | "grid" | undefined), reflected, its default slot, the parts list, label and value, and its three CSS properties, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [facts] = modules.find((module) => module.path === "dist/ocelle-facts.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect({ kind: facts?.kind, name: facts?.name, tagName: facts?.tagName, customElement: facts?.customElement, events: facts?.events }, "ocelle-facts in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleFacts", tagName: "ocelle-facts", customElement: true, events: [] });
    expect(described(facts?.members)).toEqual([
      { kind: "field", name: "density", privacy: "public", type: { text: '"compact" | undefined' }, default: "undefined", attribute: "density", reflects: true, described: true },
      { kind: "field", name: "layout", privacy: "public", type: { text: '"columns" | "stacked" | "grid" | undefined' }, default: "undefined", attribute: "layout", reflects: true, described: true },
    ]);
    expect({ slots: named(facts?.slots), parts: named(facts?.cssParts), properties: named(facts?.cssProperties) }).toEqual({
      slots: [{ name: "", described: true }],
      parts: [{ name: "list", described: true }, { name: "label", described: true }, { name: "value", described: true }],
      properties: [{ name: "--ocelle-facts-stack-below", described: true }, { name: "--ocelle-facts-value-size", described: true }, { name: "--ocelle-facts-value-line-height", described: true }],
    });
  });

  // 013 (T030; contracts/elements.md § `ocelle-empty-state`): every list stated, every member described.
  it('declares ocelle-empty-state with variant ("panel" | undefined), reflected, the slots visual, eyebrow, heading, default and actions, the part body, and no event or CSS property, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [state] = modules.find((module) => module.path === "dist/ocelle-empty-state.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect({ kind: state?.kind, name: state?.name, tagName: state?.tagName, customElement: state?.customElement, events: state?.events }, "ocelle-empty-state in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleEmptyState", tagName: "ocelle-empty-state", customElement: true, events: [] });
    expect(described(state?.members)).toEqual([
      { kind: "field", name: "variant", privacy: "public", type: { text: '"panel" | undefined' }, default: "undefined", attribute: "variant", reflects: true, described: true },
    ]);
    expect(described(state?.attributes)).toEqual([{ name: "variant", fieldName: "variant", type: { text: '"panel" | undefined' }, default: "undefined", described: true }]);
    expect({ slots: named(state?.slots), parts: named(state?.cssParts), properties: state?.cssProperties }).toEqual({
      slots: [
        { name: "visual", described: true },
        { name: "eyebrow", described: true },
        { name: "heading", described: true },
        { name: "", described: true },
        { name: "actions", described: true },
      ],
      parts: [{ name: "body", described: true }],
      properties: [],
    });
  });

  // 013 phase 3 (T048; contracts/elements.md § `ocelle-progress`): every list stated, every member described; the host
  // `aria-label` is observed, not declared (README § Element conventions).
  // 018 (tasks.md T016; contracts/elements-status.md § `ocelle-status-indicator`): `tone` (the vocabulary, default
  // "neutral", an attribute-backed accessor), `label` and `pulse` (reflected), each described; the parts dot and ring;
  // no event, method, slot, CSS property or custom state, paired with the positive presence of `tone`; the host
  // `aria-label` is not read, so it is not declared.
  it('declares ocelle-status-indicator with tone (the five values, default "neutral"), label (string | undefined) and pulse (boolean | undefined), both reflected, the parts dot and ring, and no event, method, slot, CSS property or custom state, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [indicator] = modules.find((module) => module.path === "dist/ocelle-status-indicator.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const tone = '"info" | "success" | "warning" | "danger" | "neutral"';
    expect({ kind: indicator?.kind, name: indicator?.name, tagName: indicator?.tagName, customElement: indicator?.customElement, events: indicator?.events }, "ocelle-status-indicator in the generated manifest, which now writes dist/ paths").toEqual({
      kind: "class",
      name: "OcelleStatusIndicator",
      tagName: "ocelle-status-indicator",
      customElement: true,
      events: [],
    });
    expect(described(indicator?.members)).toEqual([
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", reflects: true, described: true },
      { kind: "field", name: "pulse", privacy: "public", type: { text: "boolean | undefined" }, default: "undefined", attribute: "pulse", reflects: true, described: true },
      { kind: "field", name: "tone", type: { text: tone }, default: '"neutral"', described: true },
    ]);
    expect(described(indicator?.attributes)).toEqual([
      { name: "tone", type: { text: tone }, described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "pulse", fieldName: "pulse", type: { text: "boolean | undefined" }, default: "undefined", described: true },
    ]);
    expect({
      slots: indicator?.slots,
      parts: named(indicator?.cssParts),
      properties: indicator?.cssProperties,
      states: indicator?.cssStates,
      methods: ((indicator?.members ?? []) as Record<string, unknown>[]).filter((member) => member.kind === "method"),
      ariaLabel: JSON.stringify(indicator).includes('"aria-label"'),
    }).toEqual({
      slots: [],
      parts: [
        { name: "dot", described: true },
        { name: "ring", described: true },
      ],
      properties: [],
      states: undefined,
      methods: [],
      ariaLabel: false,
    });
  });

  // 018 (tasks.md T027; contracts/elements-status.md § `ocelle-metric`): `label` and `displayValue` (attribute
  // `display-value`), reflected, and `layout` ("stack" | "row", default "stack", an attribute-backed accessor), each
  // described; the parts label and value; no event, method, slot, CSS property or custom state, paired with the
  // positive presence of `layout`.
  it('declares ocelle-metric with label and displayValue (string | undefined, reflected, display-value), layout ("stack" | "row", default "stack"), the parts label and value, and no event, method, slot, CSS property or custom state, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [metric] = modules.find((module) => module.path === "dist/ocelle-metric.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const layout = '"stack" | "row"';
    expect({ kind: metric?.kind, name: metric?.name, tagName: metric?.tagName, customElement: metric?.customElement, events: metric?.events }, "ocelle-metric in the generated manifest, which now writes dist/ paths").toEqual({
      kind: "class",
      name: "OcelleMetric",
      tagName: "ocelle-metric",
      customElement: true,
      events: [],
    });
    expect(described(metric?.members)).toEqual([
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", reflects: true, described: true },
      { kind: "field", name: "displayValue", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "display-value", reflects: true, described: true },
      { kind: "field", name: "layout", type: { text: layout }, default: '"stack"', described: true },
    ]);
    expect(described(metric?.attributes)).toEqual([
      { name: "layout", type: { text: layout }, described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "display-value", fieldName: "displayValue", type: { text: "string | undefined" }, default: "undefined", described: true },
    ]);
    expect({
      slots: metric?.slots,
      parts: named(metric?.cssParts),
      properties: metric?.cssProperties,
      states: metric?.cssStates,
      methods: ((metric?.members ?? []) as Record<string, unknown>[]).filter((member) => member.kind === "method"),
    }).toEqual({
      slots: [],
      parts: [
        { name: "label", described: true },
        { name: "value", described: true },
      ],
      properties: [],
      states: undefined,
      methods: [],
    });
  });

  // 018 (tasks.md T038; contracts/elements-status.md § `ocelle-pill-tag`): the static members, `status` (the five
  // values, default "neutral"), `variant` ("pill" | "badge", default "pill") and `density` ("default" | "compact",
  // default "default"), attribute-backed accessors; `interactive` and `disabled` (boolean, default false) and `href`,
  // reflected; `label`, an attribute and a property, not reflected (FR-025); the default and `icon` slots; the part
  // `pill`; each described. 018 phase 5 (tasks.md T048; FR-005, SC-006): the interactive surface, each described: the
  // seven moved attributes of FR-030 in the contract's order and then their `data-ocelle-moved-*` mirrors (as 012's
  // FR-053 declares `ocelle-button`'s), after the three attribute-backed ones; the methods `focus()` and `click()`; the
  // events `click` (the native click) and `ocelle-pill-tag-activate` with its `detail` type; the custom states
  // `pressed` and `current` and no other; the part `control` after `pill`. No CSS custom property.
  it('declares ocelle-pill-tag with interactive and disabled (boolean, default false) and href (string | undefined), reflected, label (string | undefined, not reflected), status, variant and density (attribute-backed, defaults "neutral", "pill", "default"), the seven moved attributes and their mirrors, focus() and click(), the events click and ocelle-pill-tag-activate, the states pressed and current, the default and icon slots and the parts pill and control, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [pill] = modules.find((module) => module.path === "dist/ocelle-pill-tag.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const status = '"info" | "success" | "warning" | "danger" | "neutral"';
    const variant = '"pill" | "badge"';
    const density = '"default" | "compact"';
    const pillMoved = ["aria-label", "aria-labelledby", "aria-describedby", "aria-controls", "aria-current", "aria-pressed", "title"];
    const members = (pill?.members ?? []) as Record<string, unknown>[];
    expect({ kind: pill?.kind, name: pill?.name, tagName: pill?.tagName, customElement: pill?.customElement }, "ocelle-pill-tag in the generated manifest, which now writes dist/ paths").toEqual({
      kind: "class",
      name: "OcellePillTag",
      tagName: "ocelle-pill-tag",
      customElement: true,
    });
    expect(described(members.filter((member) => member.kind === "field"))).toEqual([
      { kind: "field", name: "interactive", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "interactive", reflects: true, described: true },
      { kind: "field", name: "href", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "href", reflects: true, described: true },
      { kind: "field", name: "disabled", privacy: "public", type: { text: "boolean" }, default: "false", attribute: "disabled", reflects: true, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
      { kind: "field", name: "status", type: { text: status }, default: '"neutral"', described: true },
      { kind: "field", name: "variant", type: { text: variant }, default: '"pill"', described: true },
      { kind: "field", name: "density", type: { text: density }, default: '"default"', described: true },
    ]);
    expect(members.filter((member) => member.kind === "method").map(({ kind, name, description }) => ({ kind, name, described: typeof description === "string" && description !== "" }))).toEqual([
      { kind: "method", name: "focus", described: true },
      { kind: "method", name: "click", described: true },
    ]);
    expect(described(pill?.attributes)).toEqual([
      { name: "status", type: { text: status }, described: true },
      { name: "variant", type: { text: variant }, described: true },
      { name: "density", type: { text: density }, described: true },
      ...pillMoved.map((name) => ({ name, type: { text: "string" }, described: true })),
      ...pillMoved.map((name) => ({ name: `data-ocelle-moved-${name}`, type: { text: "string" }, described: true })),
      { name: "interactive", fieldName: "interactive", type: { text: "boolean" }, default: "false", described: true },
      { name: "href", fieldName: "href", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "disabled", fieldName: "disabled", type: { text: "boolean" }, default: "false", described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
    ]);
    expect({
      events: described(pill?.events),
      slots: named(pill?.slots),
      parts: named(pill?.cssParts),
      properties: pill?.cssProperties,
      states: named(pill?.cssStates),
    }).toEqual({
      // The analyzer lists the event the source dispatches before the one only the JSDoc names (the native click).
      events: [
        { name: "ocelle-pill-tag-activate", type: { text: "CustomEvent<Record<string, never>>" }, described: true },
        { name: "click", type: { text: "MouseEvent" }, described: true },
      ],
      slots: [
        { name: "", described: true },
        { name: "icon", described: true },
      ],
      parts: [
        { name: "pill", described: true },
        { name: "control", described: true },
      ],
      properties: [],
      states: [
        { name: "pressed", described: true },
        { name: "current", described: true },
      ],
    });
  });

  it('declares ocelle-progress with value and max (number | undefined), valueText, label, showLabel, size ("compact" | undefined, reflected) and ground ("tinted" | undefined, reflected), no slot, the parts track, fill, label and value-text, and no event or CSS property, each described', async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [bar] = modules.find((module) => module.path === "dist/ocelle-progress.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const field = (name: string, type: string, attribute: string, reflects = false): Record<string, unknown> => ({
      kind: "field",
      name,
      privacy: "public",
      type: { text: type },
      default: "undefined",
      attribute,
      ...(reflects ? { reflects: true } : {}),
      described: true,
    });
    const attribute = (name: string, fieldName: string, type: string): Record<string, unknown> => ({ name, fieldName, type: { text: type }, default: "undefined", described: true });
    expect({ kind: bar?.kind, name: bar?.name, tagName: bar?.tagName, customElement: bar?.customElement, events: bar?.events }, "ocelle-progress in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleProgress", tagName: "ocelle-progress", customElement: true, events: [] });
    expect(described(bar?.members)).toEqual([
      field("value", "number | undefined", "value"),
      field("max", "number | undefined", "max"),
      field("valueText", "string | undefined", "value-text"),
      field("label", "string | undefined", "label"),
      field("showLabel", "boolean | undefined", "show-label"),
      field("size", '"compact" | undefined', "size", true),
      field("ground", '"tinted" | undefined', "ground", true),
    ]);
    expect(described(bar?.attributes)).toEqual([
      attribute("value", "value", "number | undefined"),
      attribute("max", "max", "number | undefined"),
      attribute("value-text", "valueText", "string | undefined"),
      attribute("label", "label", "string | undefined"),
      attribute("show-label", "showLabel", "boolean | undefined"),
      attribute("size", "size", '"compact" | undefined'),
      attribute("ground", "ground", '"tinted" | undefined'),
    ]);
    expect({ slots: bar?.slots, parts: named(bar?.cssParts), properties: bar?.cssProperties, ariaLabel: JSON.stringify(bar).includes('"aria-label"') }).toEqual({
      slots: [],
      parts: [
        { name: "track", described: true },
        { name: "fill", described: true },
        { name: "label", described: true },
        { name: "value-text", described: true },
      ],
      properties: [],
      ariaLabel: false,
    });
  });

  it("declares ocelle-fact with label (string | undefined) and wrap (\"anywhere\" | undefined), reflected, its default slot, the part label and the two value hooks, each described", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [fact] = modules.find((module) => module.path === "dist/ocelle-fact.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect({ name: fact?.name, tagName: fact?.tagName, events: fact?.events }, "ocelle-fact in the generated manifest, which now writes dist/ paths").toEqual({ name: "OcelleFact", tagName: "ocelle-fact", events: [] });
    expect(described(fact?.members)).toEqual([
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", reflects: true, described: true },
      { kind: "field", name: "wrap", privacy: "public", type: { text: '"anywhere" | undefined' }, default: "undefined", attribute: "wrap", reflects: true, described: true },
    ]);
    expect({ slots: named(fact?.slots), parts: named(fact?.cssParts), properties: named(fact?.cssProperties) }).toEqual({
      slots: [{ name: "", described: true }],
      parts: [{ name: "label", described: true }],
      properties: [{ name: "--ocelle-facts-value-size", described: true }, { name: "--ocelle-facts-value-line-height", described: true }],
    });
  });

  // 019 phase 2 (T034; contracts/ocelle-event-timeline.md, contracts/ocelle-timeline-event.md, research R-10): the two
  // timeline modules declare only their class; the event declares the default and the time slot and the time and
  // content parts; the internal timeline-time module is not in the manifest.
  it("declares ocelle-timeline-event with time (string | undefined) and wrap (\"anywhere\" | undefined), reflected, the default and time slots and the time and content parts, its module declaring only its class; ocelle-event-timeline with label (string | undefined), not reflected, the default slot and the list part; timeline-time not a module", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[]; exports?: Record<string, unknown>[] }[];
    const eventModule = modules.find((module) => module.path === "dist/ocelle-timeline-event.js");
    const timelineModule = modules.find((module) => module.path === "dist/ocelle-event-timeline.js");
    const [event] = eventModule?.declarations ?? [];
    const [timeline] = timelineModule?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect({
      declarations: [eventModule?.declarations.map((each) => each.name), timelineModule?.declarations.map((each) => each.name)],
      exported: eventModule?.exports?.map((each) => each.name),
      internal: modules.some((module) => module.path.includes("timeline-time")),
      event: { name: event?.name, tagName: event?.tagName, events: event?.events },
      timeline: { name: timeline?.name, tagName: timeline?.tagName, events: timeline?.events },
    }, "ocelle-timeline-event in the generated manifest, which now writes dist/ paths").toEqual({
      declarations: [["OcelleTimelineEvent"], ["OcelleEventTimeline"]],
      exported: ["OcelleTimelineEvent", "ocelle-timeline-event"],
      internal: false,
      event: { name: "OcelleTimelineEvent", tagName: "ocelle-timeline-event", events: [] },
      timeline: { name: "OcelleEventTimeline", tagName: "ocelle-event-timeline", events: [] },
    });
    expect(described(event?.members)).toEqual([
      { kind: "field", name: "time", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "time", reflects: true, described: true },
      { kind: "field", name: "wrap", privacy: "public", type: { text: '"anywhere" | undefined' }, default: "undefined", attribute: "wrap", reflects: true, described: true },
    ]);
    expect(described(timeline?.members)).toEqual([{ kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true }]);
    expect({
      event: { slots: named(event?.slots), parts: named(event?.cssParts), properties: named(event?.cssProperties) },
      timeline: { slots: named(timeline?.slots), parts: named(timeline?.cssParts), properties: named(timeline?.cssProperties) },
    }).toEqual({
      event: { slots: [{ name: "", described: true }, { name: "time", described: true }], parts: [{ name: "time", described: true }, { name: "content", described: true }], properties: [] },
      timeline: { slots: [{ name: "", described: true }], parts: [{ name: "list", described: true }], properties: [] },
    });
  });

  // 019 phase 3 (T057, T067; contracts/ocelle-evidence-chain.md, contracts/ocelle-evidence-step.md): the two chain
  // modules declare only their class; the step declares variant and wrap, reflected, the default slot and the content
  // part; the chain declares label, not reflected, the default slot and the list part; neither has an event.
  it("declares ocelle-evidence-step with variant (\"chip\" | undefined) and wrap (\"anywhere\" | undefined), reflected, the default slot and the content part; ocelle-evidence-chain with label (string | undefined), not reflected, the default slot and the list part; each module declaring only its class, with no event", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const stepModule = modules.find((module) => module.path === "dist/ocelle-evidence-step.js");
    const chainModule = modules.find((module) => module.path === "dist/ocelle-evidence-chain.js");
    const [step] = stepModule?.declarations ?? [];
    const [chain] = chainModule?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect({
      declarations: [stepModule?.declarations.map((each) => each.name), chainModule?.declarations.map((each) => each.name)],
      step: { name: step?.name, tagName: step?.tagName, events: step?.events },
      chain: { name: chain?.name, tagName: chain?.tagName, events: chain?.events },
    }, "ocelle-evidence-step in the generated manifest, which now writes dist/ paths").toEqual({
      declarations: [["OcelleEvidenceStep"], ["OcelleEvidenceChain"]],
      step: { name: "OcelleEvidenceStep", tagName: "ocelle-evidence-step", events: [] },
      chain: { name: "OcelleEvidenceChain", tagName: "ocelle-evidence-chain", events: [] },
    });
    expect(described(step?.members)).toEqual([
      { kind: "field", name: "variant", privacy: "public", type: { text: '"chip" | undefined' }, default: "undefined", attribute: "variant", reflects: true, described: true },
      { kind: "field", name: "wrap", privacy: "public", type: { text: '"anywhere" | undefined' }, default: "undefined", attribute: "wrap", reflects: true, described: true },
    ]);
    expect(described(chain?.members)).toEqual([{ kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true }]);
    expect({
      step: { slots: named(step?.slots), parts: named(step?.cssParts), properties: named(step?.cssProperties) },
      chain: { slots: named(chain?.slots), parts: named(chain?.cssParts), properties: named(chain?.cssProperties) },
    }).toEqual({
      step: { slots: [{ name: "", described: true }], parts: [{ name: "content", described: true }], properties: [] },
      chain: { slots: [{ name: "", described: true }], parts: [{ name: "list", described: true }], properties: [] },
    });
  });

  // 020 phase 1 (T007; contracts/elements.md § `ocelle-disclosure`; FR-017): every list stated, every member described;
  // the moved attributes and their mirrors, and the mapped `aria-expanded`, declared with `@attr` before the property's
  // attribute; `aria-expanded` is an attribute only, not a property; no CSS custom property.
  it("declares ocelle-disclosure with open (boolean | undefined, reflected), click() and focus(), the moved aria-label, aria-labelledby, aria-describedby and title with their four mirrors and the mapped aria-expanded, the slots summary, icon and default, the event ocelle-disclosure-toggle with its detail, the parts details, summary and panel, the state open and no CSS property, each described", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [disclosure] = modules.find((module) => module.path === "dist/ocelle-disclosure.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    const disclosureMoved = ["aria-label", "aria-labelledby", "aria-describedby", "title"];
    expect({ kind: disclosure?.kind, name: disclosure?.name, tagName: disclosure?.tagName, customElement: disclosure?.customElement }, "ocelle-disclosure in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleDisclosure", tagName: "ocelle-disclosure", customElement: true });
    const members = described(disclosure?.members);
    expect(members.map(({ kind, name }) => ({ kind, name }))).toEqual([
      { kind: "field", name: "open" },
      { kind: "method", name: "click" },
      { kind: "method", name: "focus" },
    ]);
    expect(members[0]).toEqual({ kind: "field", name: "open", privacy: "public", type: { text: "boolean | undefined" }, default: "undefined", attribute: "open", reflects: true, described: true });
    expect(members.map((member) => member.described)).toEqual([true, true, true]);
    expect(described(disclosure?.attributes)).toEqual([
      ...disclosureMoved.map((name) => ({ name, type: { text: "string" }, described: true })),
      ...disclosureMoved.map((name) => ({ name: `data-ocelle-moved-${name}`, type: { text: "string" }, described: true })),
      { name: "aria-expanded", type: { text: '"true" | "false"' }, described: true },
      { name: "open", fieldName: "open", type: { text: "boolean | undefined" }, default: "undefined", described: true },
    ]);
    expect({
      slots: named(disclosure?.slots),
      parts: named(disclosure?.cssParts),
      states: named(disclosure?.cssStates),
      events: described(disclosure?.events),
      properties: disclosure?.cssProperties,
      expandedProperty: members.some((member) => member.name === "ariaExpanded" || member.attribute === "aria-expanded"),
    }).toEqual({
      slots: [
        { name: "summary", described: true },
        { name: "icon", described: true },
        { name: "", described: true },
      ],
      parts: [
        { name: "details", described: true },
        { name: "summary", described: true },
        { name: "panel", described: true },
      ],
      states: [{ name: "open", described: true }],
      events: [{ name: "ocelle-disclosure-toggle", type: { text: "CustomEvent<{ open: boolean }>" }, described: true }],
      properties: [],
      expandedProperty: false,
    });
  });

  // 020 phase 2 (T027; contracts/elements.md § `ocelle-code-block`; FR-035): every list stated, every member described;
  // `overflow` and `digest` reflected, `label` not; no slot (the description says the text is the light DOM's text
  // content), no event, the parts `block` and `code`, no CSS custom property; `aria-label` is observed, not a property.
  it("declares ocelle-code-block with overflow (string | undefined, reflected), label (string | undefined, not reflected) and digest (boolean | undefined, reflected), each described with the default undefined, no slot, no event, the parts block and code, and no CSS property", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as { path: string; declarations: Record<string, unknown>[] }[];
    const [codeBlock] = modules.find((module) => module.path === "dist/ocelle-code-block.js")?.declarations ?? [];
    const named = (list: unknown): unknown => ((list ?? []) as Record<string, unknown>[]).map(({ name, description }) => ({ name, described: typeof description === "string" && description !== "" }));
    const described = (list: unknown): Record<string, unknown>[] =>
      ((list ?? []) as Record<string, unknown>[]).map(({ description, ...rest }) => ({ ...rest, described: typeof description === "string" && description !== "" }));
    expect({ kind: codeBlock?.kind, name: codeBlock?.name, tagName: codeBlock?.tagName, customElement: codeBlock?.customElement }, "ocelle-code-block in the generated manifest, which now writes dist/ paths").toEqual({ kind: "class", name: "OcelleCodeBlock", tagName: "ocelle-code-block", customElement: true });
    expect(typeof codeBlock?.description === "string" && codeBlock.description.includes("light-DOM text content")).toBe(true);
    expect(described(codeBlock?.members)).toEqual([
      { kind: "field", name: "overflow", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "overflow", reflects: true, described: true },
      { kind: "field", name: "label", privacy: "public", type: { text: "string | undefined" }, default: "undefined", attribute: "label", described: true },
      { kind: "field", name: "digest", privacy: "public", type: { text: "boolean | undefined" }, default: "undefined", attribute: "digest", reflects: true, described: true },
    ]);
    expect(described(codeBlock?.attributes)).toEqual([
      { name: "overflow", fieldName: "overflow", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "label", fieldName: "label", type: { text: "string | undefined" }, default: "undefined", described: true },
      { name: "digest", fieldName: "digest", type: { text: "boolean | undefined" }, default: "undefined", described: true },
    ]);
    expect({ slots: codeBlock?.slots, events: codeBlock?.events, parts: named(codeBlock?.cssParts), properties: codeBlock?.cssProperties, states: codeBlock?.cssStates ?? [] }).toEqual({
      slots: [],
      events: [],
      parts: [
        { name: "block", described: true },
        { name: "code", described: true },
      ],
      properties: [],
      states: [],
    });
  });

  it("rejects a root without an element module, naming the directory", async () => {
    await expect(generate(fileURLToPath(new URL(".", import.meta.url)))).rejects.toThrow(/packages\/elements\/src/);
  });
});

/** What `call` returns, or the error it throws, so that an unexpected throw fails the assertion on its result. */
function outcome<T>(call: () => T): T | Error {
  try {
    return call();
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

/** A predicate over the `sources` that exist, recording every source it is asked about. */
function recording(answer: boolean | readonly string[]): { exists: (source: string) => boolean; calls: string[] } {
  const calls: string[] = [];
  return { calls, exists: (source) => (calls.push(source), typeof answer === "boolean" ? answer : answer.includes(source)) };
}

// specs/045-manifest-dist-paths FR-002, FR-003; contracts/manifest-paths.md; research.md R-02: the mapping of a source
// reference to the shipped module that holds it, for the three forms the analyzer writes (`src/p.ts`, `/src/p.ts`,
// `./p.ts`), in the contract's order: normalise, read `.js` as `.ts`, outside `src/`, not `.ts`, missing.
describe("shippedPath(reference, from, exists)", () => {
  it.each([
    { label: "src/<p>.ts", reference: "src/ocelle-x.ts", from: "src/ocelle-x.ts", source: "src/ocelle-x.ts", shipped: "dist/ocelle-x.js" },
    { label: "/src/<p>.ts", reference: "/src/base.ts", from: "src/a.ts", source: "src/base.ts", shipped: "dist/base.js" },
    { label: "./<p>.ts", reference: "./base.ts", from: "src/a.ts", source: "src/base.ts", shipped: "dist/base.js" },
    { label: "./<p>.js, a source reading", reference: "./p.js", from: "src/a.ts", source: "src/p.ts", shipped: "dist/p.js" },
    { label: "an import's /src/<p>.js", reference: "/src/base.js", from: "src/a.ts", source: "src/base.ts", shipped: "dist/base.js" },
    { label: "an export *'s src/<p>.js", reference: "src/base.js", from: "src/a.ts", source: "src/base.ts", shipped: "dist/base.js" },
    { label: "a named re-export's ./<p>.js", reference: "./base.js", from: "src/a.ts", source: "src/base.ts", shipped: "dist/base.js" },
    { label: "./sub/x.ts from src/a.ts", reference: "./sub/x.ts", from: "src/a.ts", source: "src/sub/x.ts", shipped: "dist/sub/x.js" },
    { label: "./sub/x.ts from src/sub/a.ts, against the directory of the referrer", reference: "./sub/x.ts", from: "src/sub/a.ts", source: "src/sub/sub/x.ts", shipped: "dist/sub/sub/x.js" },
    { label: "../icons.ts from src/sub/a.ts", reference: "../icons.ts", from: "src/sub/a.ts", source: "src/icons.ts", shipped: "dist/icons.js" },
    { label: "../icons.ts from src/sub/a.ts with a .js ending", reference: "../icons.js", from: "src/sub/a.ts", source: "src/icons.ts", shipped: "dist/icons.js" },
    { label: "a four-segment path outside components/", reference: "src/x/y/ocelle-a/ocelle-a.ts", from: "src/a.ts", source: "src/x/y/ocelle-a/ocelle-a.ts", shipped: "dist/x/y/ocelle-a/ocelle-a.js" },
    { label: "a nested path whose segment is not the stem", reference: "src/components/a/b/ocelle-a.ts", from: "src/a.ts", source: "src/components/a/b/ocelle-a.ts", shipped: "dist/components/a/b/ocelle-a.js" },
    { label: "../../../shared/icons.ts from a component dir", reference: "../../../shared/icons.ts", from: "src/components/atoms/ocelle-icon/ocelle-icon.ts", source: "src/shared/icons.ts", shipped: "dist/icons.js" },
    { label: "./spinner.ts from a component dir, an owned helper", reference: "./spinner.ts", from: "src/components/atoms/ocelle-button/ocelle-button.ts", source: "src/components/atoms/ocelle-button/spinner.ts", shipped: "dist/spinner.js" },
    { label: "a component dir whose name merely contains the tag pattern", reference: "src/components/atoms/xocelle-a/ocelle-a.ts", from: "src/a.ts", source: "src/components/atoms/xocelle-a/ocelle-a.ts", shipped: "dist/components/atoms/xocelle-a/ocelle-a.js" },
    { label: "a component dir with trailing junk the anchors reject", reference: "src/components/atoms/ocelle-a.x/ocelle-a.x.ts", from: "src/a.ts", source: "src/components/atoms/ocelle-a.x/ocelle-a.x.ts", shipped: "dist/components/atoms/ocelle-a.x/ocelle-a.x.js" },
  ])("maps $label to $shipped when $source exists", ({ reference, from, source, shipped }) => {
    const { exists, calls } = recording([source]);
    expect(outcome(() => shippedPath(reference, from, exists))).toBe(shipped);
    expect(calls).toEqual([source]);
  });

  it.each([
    { reference: "./p.js", source: "src/p.ts" },
    { reference: "/src/base.js", source: "src/base.ts" },
    { reference: "src/base.js", source: "src/base.ts" },
    { reference: "./base.js", source: "src/base.ts" },
    { reference: "./base.ts", source: "src/base.ts" },
  ])("rejects $reference, naming $source, when the source is missing (a false predicate)", ({ reference, source }) => {
    const { exists, calls } = recording(false);
    expect(() => shippedPath(reference, "src/a.ts", exists)).toThrow(new Error(`src/a.ts: reference "${reference}" names ${source}, which does not exist`));
    expect(calls).toEqual([source]);
  });

  it("rejects ./p.js when src/p.js's source src/p.ts is missing but another source exists", () => {
    const { exists } = recording(["src/p.js"]);
    expect(() => shippedPath("./p.js", "src/a.ts", exists)).toThrow(new Error('src/a.ts: reference "./p.js" names src/p.ts, which does not exist'));
  });

  it.each(["../outside.ts", "src/../outside.ts", "/src/../outside.ts"])("rejects %s as outside src/ without asking whether it exists, for the three forms", (reference) => {
    const { exists, calls } = recording(true);
    expect(() => shippedPath(reference, "src/a.ts", exists)).toThrow(new Error(`src/a.ts: reference "${reference}" resolves outside src/`));
    expect(calls).toEqual([]);
  });

  it("rejects the stripped outside.ts of an export * as outside src/, from src/a.ts, without asking whether it exists", () => {
    const { exists, calls } = recording(true);
    expect(() => shippedPath("outside.ts", "src/a.ts", exists)).toThrow(new Error('src/a.ts: reference "outside.ts" resolves outside src/'));
    expect(calls).toEqual([]);
  });

  it("rejects ../ above src/ from a subdirectory too, naming the referrer", () => {
    const { exists, calls } = recording(true);
    expect(() => shippedPath("../../outside.ts", "src/sub/a.ts", exists)).toThrow(new Error('src/sub/a.ts: reference "../../outside.ts" resolves outside src/'));
    expect(calls).toEqual([]);
  });

  it.each(["src/x.css", "/src/x.css", "./x.css", "./x.json"])("rejects %s as not a .ts source without asking whether it exists, for the three forms", (reference) => {
    const { exists, calls } = recording(true);
    expect(() => shippedPath(reference, "src/a.ts", exists)).toThrow(new Error(`src/a.ts: reference "${reference}" is not a .ts source`));
    expect(calls).toEqual([]);
  });
});

describe("sourcePath(shipped)", () => {
  it.each([
    { shipped: "dist/ocelle-x.js", source: "src/ocelle-x.ts" },
    { shipped: "dist/icons.js", source: "src/icons.ts" },
    { shipped: "dist/sub/x.js", source: "src/sub/x.ts" },
  ])("maps $shipped to $source", ({ shipped, source }) => {
    expect(outcome(() => sourcePath(shipped))).toBe(source);
  });

  it("inverts shippedPath for every shipped path it makes", () => {
    for (const source of ["src/ocelle-x.ts", "src/sub/x.ts"]) expect(outcome(() => sourcePath(shippedPath(source, "src/a.ts", () => true)))).toBe(source);
  });

  it.each(["src/x.ts", "dist/x.ts", "dist/x.css", "x.js", "./dist/x.js", "/dist/x.js", "", "dist/.js"])("rejects %j, which is not dist/<p>.js", (input) => {
    expect(outcome(() => sourcePath("dist/ocelle-x.js"))).toBe("src/ocelle-x.ts");
    expect(() => sourcePath(input)).toThrow(Error);
    expect(() => sourcePath(input)).not.toThrow(/not implemented/);
  });
});

/** A raw module of the analyzer's shape. */
const rawModule = (path: string, declarations: Json[], exports: Json[]): Json => ({ kind: "javascript-module", path, declarations, exports });

/** A raw element declaration `name` with the tag `tag`. */
const rawElement = (name: string, tag: string | undefined, extra: Json = {}): Json => ({
  kind: "class",
  name,
  superclass: { name: "LitElement", package: "lit" },
  ...(tag === undefined ? {} : { tagName: tag }),
  customElement: true,
  ...extra,
});

/** A raw manifest of `modules`. */
const rawOf = (...modules: Json[]): Manifest => ({ schemaVersion: "1.0.0", readme: "", modules });

/** The exports of the module at `path` of a normalised manifest. */
const exportsOf = (manifest: Manifest, path: string): unknown => (manifest.modules as Json[]).find((module) => module.path === path)?.exports;

const own = (name: string, module: string): Json => ({ kind: "js", name, declaration: { name, module } });
const definition = (tag: string, name: string, module: string): Json => ({ kind: "custom-element-definition", name: tag, declaration: { name, module } });

// specs/045-manifest-dist-paths FR-002, FR-004, FR-006; research.md R-01, R-02a, R-03: the normaliser writes the shipped
// path of every module path and module reference, moves the package specifier of a named re-export to `package`, and
// adds one definition export per tagged element.
describe("normalise(raw, names, exists): shipped paths and definition exports", () => {
  it("rewrites a module's path, an own-class export, a re-export, a member's inheritedFrom and a superclass module, and asks exists about each source", () => {
    const base = { name: "Base", module: "src/base.ts" };
    const element = rawElement("A", "ocelle-a", {
      superclass: { name: "Base", module: "/src/base.ts" },
      members: [{ kind: "field", name: "x", privacy: "public", description: "X.", inheritedFrom: base }],
      attributes: [{ name: "x", fieldName: "x", description: "X.", inheritedFrom: base }],
    });
    const { exists, calls } = recording(["src/ocelle-a.ts", "src/base.ts", "src/icons.ts"]);
    const out = normalise(rawOf(rawModule("src/ocelle-a.ts", [element], [own("IconName", "./icons.ts"), own("A", "src/ocelle-a.ts")])), [], exists);
    const [declared] = ((out.modules as Json[])[0]?.declarations ?? []) as Json[];
    expect({
      path: (out.modules as Json[])[0]?.path,
      exports: exportsOf(out, "dist/ocelle-a.js"),
      superclass: declared?.superclass,
      members: ((declared?.members ?? []) as Json[]).map((member) => member.inheritedFrom),
      attributes: ((declared?.attributes ?? []) as Json[]).map((attribute) => attribute.inheritedFrom),
      asked: [...new Set(calls)].sort(),
    }).toEqual({
      path: "dist/ocelle-a.js",
      exports: [own("IconName", "dist/icons.js"), own("A", "dist/ocelle-a.js"), definition("ocelle-a", "A", "dist/ocelle-a.js")],
      superclass: { name: "Base", module: "dist/base.js" },
      members: [{ name: "Base", module: "dist/base.js" }],
      attributes: [{ name: "Base", module: "dist/base.js" }],
      asked: ["src/base.ts", "src/icons.ts", "src/ocelle-a.ts"],
    });
  });

  it("rewrites a { module } under any key, so no key is named in a list: mixins, an unknown nested key and a non-element declaration", () => {
    const element = rawElement("A", "ocelle-a", { mixins: [{ name: "M", module: "src/mixin.ts" }], unknown: { deep: [{ nested: { name: "N", module: "./n.ts" } }] } });
    const helper = { kind: "function", name: "helper", extra: { name: "H", module: "/src/h.ts" } };
    const { exists } = recording(["src/ocelle-a.ts", "src/mixin.ts", "src/n.ts", "src/h.ts"]);
    const out = normalise(rawOf({ ...rawModule("src/ocelle-a.ts", [element, helper], [own("A", "src/ocelle-a.ts")]), extra: [{ module: "src/mixin.ts" }] }), [], exists);
    const [module] = out.modules as Json[];
    const [first, second] = (module?.declarations ?? []) as Json[];
    expect({ mixins: first?.mixins, unknown: first?.unknown, helper: second?.extra, extra: module?.extra }).toEqual({
      mixins: [{ name: "M", module: "dist/mixin.js" }],
      unknown: { deep: [{ nested: { name: "N", module: "dist/n.js" } }] },
      helper: { name: "H", module: "dist/h.js" },
      extra: [{ module: "dist/mixin.js" }],
    });
  });

  it("leaves a package reference alone and does not ask exists about it", () => {
    const element = rawElement("A", "ocelle-a", { mixins: [{ name: "M", package: "lit" }] });
    const reexport = { kind: "js", name: "*", declaration: { name: "litns", package: "lit" } };
    const { exists, calls } = recording(true);
    const out = normalise(rawOf(rawModule("src/ocelle-a.ts", [element], [reexport])), [], exists);
    const [module] = out.modules as Json[];
    expect({ superclass: ((module?.declarations ?? []) as Json[])[0]?.superclass, mixins: ((module?.declarations ?? []) as Json[])[0]?.mixins, exports: module?.exports, asked: calls }).toEqual({
      superclass: { name: "LitElement", package: "lit" },
      mixins: [{ name: "M", package: "lit" }],
      exports: [reexport, definition("ocelle-a", "A", "dist/ocelle-a.js")],
      asked: ["src/ocelle-a.ts"],
    });
  });

  it.each(["lit", "@lit/reactive-element", "lit/decorators.js"])("moves the named re-export of the package %s to package, unchanged, with no module, without asking exists", (specifier) => {
    const named = { kind: "js", name: "css", declaration: { name: "css", module: specifier } };
    const { exists, calls } = recording(true);
    const out = normalise(rawOf(rawModule("src/ocelle-a.ts", [rawElement("A", "ocelle-a")], [named, own("A", "src/ocelle-a.ts")])), [], exists);
    expect(exportsOf(out, "dist/ocelle-a.js")).toEqual([
      { kind: "js", name: "css", declaration: { name: "css", package: specifier } },
      own("A", "dist/ocelle-a.js"),
      definition("ocelle-a", "A", "dist/ocelle-a.js"),
    ]);
    expect(calls).toEqual(["src/ocelle-a.ts"]);
  });

  it("tells a package specifier by the export's own name, not the declaration's: export * from and export * as ns from outside src/ are rejected as outside src/, not moved", () => {
    const star = { kind: "js", name: "*", declaration: { name: "*", module: "o3.ts" } };
    const alias = { kind: "js", name: "*", declaration: { name: "ns", module: "outside2.ts" } };
    const { exists, calls } = recording(true);
    expect(() => normalise(rawOf(rawModule("src/ocelle-a.ts", [rawElement("A", "ocelle-a")], [star])), [], exists)).toThrow(new Error('src/ocelle-a.ts: reference "o3.ts" resolves outside src/'));
    expect(() => normalise(rawOf(rawModule("src/ocelle-a.ts", [rawElement("A", "ocelle-a")], [alias])), [], exists)).toThrow(new Error('src/ocelle-a.ts: reference "outside2.ts" resolves outside src/'));
    expect(calls.filter((source) => !source.startsWith("src/"))).toEqual([]);
  });

  it("maps export * as icons from ./icons.ts (module src/icons.ts) to dist/icons.js, and leaves export * as litns from lit (package lit) alone", () => {
    const icons = { kind: "js", name: "*", declaration: { name: "icons", module: "src/icons.ts" } };
    const litns = { kind: "js", name: "*", declaration: { name: "litns", package: "lit" } };
    const out = normalise(rawOf(rawModule("src/ocelle-a.ts", [], [icons, litns])), [], recording(["src/icons.ts"]).exists);
    expect(exportsOf(out, "dist/ocelle-a.js")).toEqual([{ kind: "js", name: "*", declaration: { name: "icons", module: "dist/icons.js" } }, litns]);
  });

  it("adds one definition export per tagged element, in declaration order after the other exports, from the module's shipped path", () => {
    const out = normalise(
      rawOf(rawModule("src/ocelle-a.ts", [rawElement("B", "ocelle-b"), rawElement("A", "ocelle-a")], [own("IconName", "./icons.ts"), own("B", "src/ocelle-a.ts"), own("A", "src/ocelle-a.ts")])),
      [],
      recording(["src/ocelle-a.ts", "src/icons.ts"]).exists,
    );
    expect(exportsOf(out, "dist/ocelle-a.js")).toEqual([
      own("IconName", "dist/icons.js"),
      own("B", "dist/ocelle-a.js"),
      own("A", "dist/ocelle-a.js"),
      definition("ocelle-b", "B", "dist/ocelle-a.js"),
      definition("ocelle-a", "A", "dist/ocelle-a.js"),
    ]);
  });

  it("adds a definition export to a module with no exports list, and none to a module with no element, or to an element without a tag name", () => {
    const helper = { kind: "function", name: "helper" };
    const { exists } = recording(true);
    const out = normalise(
      rawOf(
        rawModule("src/helper.ts", [helper], [own("helper", "src/helper.ts")]),
        rawModule("src/ocelle-notag.ts", [rawElement("NoTag", undefined)], [own("NoTag", "src/ocelle-notag.ts")]),
        { kind: "javascript-module", path: "src/ocelle-bare.ts", declarations: [rawElement("Bare", "ocelle-bare")] },
      ),
      [],
      exists,
    );
    expect({ helper: exportsOf(out, "dist/helper.js"), notag: exportsOf(out, "dist/ocelle-notag.js"), bare: exportsOf(out, "dist/ocelle-bare.js") }).toEqual({
      helper: [own("helper", "dist/helper.js")],
      notag: [own("NoTag", "dist/ocelle-notag.js")],
      bare: [definition("ocelle-bare", "Bare", "dist/ocelle-bare.js")],
    });
  });

  it("keeps exactly one definition export for a tag the raw manifest already defines, after the analyzer's other exports (FR-006), and adds the tags it lacks", () => {
    const raw = rawOf(
      rawModule("src/ocelle-a.ts", [rawElement("A", "ocelle-a"), rawElement("B", "ocelle-b")], [definition("ocelle-a", "A", "src/ocelle-a.ts"), own("A", "src/ocelle-a.ts"), own("B", "src/ocelle-a.ts")]),
    );
    const out = normalise(raw, [], recording(["src/ocelle-a.ts"]).exists);
    expect(exportsOf(out, "dist/ocelle-a.js")).toEqual([
      own("A", "dist/ocelle-a.js"),
      own("B", "dist/ocelle-a.js"),
      definition("ocelle-a", "A", "dist/ocelle-a.js"),
      definition("ocelle-b", "B", "dist/ocelle-a.js"),
    ]);
  });

  it("orders the modules by their shipped paths and leaves raw untouched", () => {
    const raw = rawOf(rawModule("src/ocelle-zeta.ts", [], []), rawModule("src/ocelle-alpha.ts", [], []));
    const before = structuredClone(raw);
    const out = normalise(raw, [], recording(true).exists);
    expect((out.modules as Json[]).map((module) => module.path)).toEqual(["dist/ocelle-alpha.js", "dist/ocelle-zeta.js"]);
    expect(raw).toEqual(before);
  });
});

/** Every object under `value` that has a string `module` and no `package`, and every `package` one. */
function references(value: unknown, found: { module: Json[]; package: Json[] } = { module: [], package: [] }): { module: Json[]; package: Json[] } {
  if (Array.isArray(value)) for (const each of value) references(each, found);
  else if (typeof value === "object" && value !== null) {
    const object = value as Json;
    if (typeof object.package === "string") found.package.push(object);
    else if (typeof object.module === "string") found.module.push(object);
    for (const each of Object.values(object)) references(each, found);
  }
  return found;
}

interface GeneratedModule {
  path: string;
  declarations?: Json[];
  exports?: Json[];
}

/** A copy of a JSON value with every object's keys in code-point order, as the generator serialises them. */
function keysSorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(keysSorted);
  if (value === null || typeof value !== "object") return value;
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries.map(([key, inner]) => [key, keysSorted(inner)]));
}

/** The `define(<tag>, <Class>)` call of an element source, with `satisfies` unwrapped, or undefined. */
function defineCall(text: string): { tag: string; name: string } | undefined {
  const call = /\bdefine\(\s*"([^"]+)"(?:\s+satisfies\s+[^,]+?)?\s*,\s*(\w+)\s*\)/.exec(text);
  return call?.[1] === undefined || call[2] === undefined ? undefined : { tag: call[1], name: call[2] };
}

// specs/045-manifest-dist-paths FR-001, FR-002, FR-004, FR-005, FR-006; SC-001: the repository's manifest names the
// shipped modules.
describe("generate(root) on the repository's element source: shipped paths and definition exports (specs/045-manifest-dist-paths)", () => {
  /** The source a shipped dist path names: the flat src-root module, the src/shared/ module (RISK-009) or the co-located one since the 065 probe (RISK-002). */
  const sourceFile = (shipped: string): string => {
    const relative = shipped.replace(/^dist\//, "src/").replace(/\.js$/, ".ts");
    const flat = join(repo, "packages/elements", relative);
    if (existsSync(flat)) return flat;
    const shared = join(repo, "packages/elements", "src", "shared", basename(relative));
    if (existsSync(shared)) return shared;
    const tag = basename(relative, ".ts");
    const [nested] = globSync(`packages/elements/src/components/*/${tag}/${tag}.ts`, { cwd: repo });
    return nested === undefined ? flat : join(repo, nested);
  };

  it("lists 53 modules whose every path and every module reference is a dist/*.js with an existing src/*.ts", async () => {
    const manifest = await generate(repo);
    const modules = manifest.modules as GeneratedModule[];
    const found = references(manifest.modules).module;
    const names = [...modules.map((module) => module.path), ...found.map((object) => String(object.module))];
    const bad = names.filter((name) => !/^dist\/[\w./-]+\.js$/.test(name) || !existsSync(sourceFile(name)));
    expect({ count: modules.length, bad: [...new Set(bad)] }).toEqual({ count: 53, bad: [] });
  });

  it("states one definition export per element, with no duplicate tag, each agreeing with the define(<tag>, <Class>) call of its source module", async () => {
    const modules = (await generate(repo)).modules as GeneratedModule[];
    const found: { path: string; defined: unknown; call: unknown }[] = [];
    const tags: string[] = [];
    for (const module of modules) {
      const defined = (module.exports ?? []).filter((each) => each.kind === "custom-element-definition");
      tags.push(...defined.map((each) => String(each.name)));
      const call = defineCall(readFileSync(sourceFile(module.path), "utf8"));
      found.push({ path: module.path, defined, call: call === undefined ? undefined : [keysSorted(definition(call.tag, call.name, module.path))] });
    }
    expect(found.filter((each) => JSON.stringify(each.defined) !== JSON.stringify(each.call)).map((each) => each.path)).toEqual([]);
    expect(found.filter((each) => each.call === undefined).map((each) => each.path)).toEqual([]);
    expect({ count: tags.length, duplicates: tags.filter((tag, index) => tags.indexOf(tag) !== index) }).toEqual({ count: 53, duplicates: [] });
  });

  it("gives each element module the path of its package.json exports target ./dist/<name>.js, which it only reads", async () => {
    const pack = JSON.parse(readFileSync(join(repo, "packages/elements/package.json"), "utf8")) as { exports: Record<string, string> };
    const targets = Object.entries(pack.exports)
      .filter(([key]) => /^\.\/ocelle-[\w-]+\.js$/.test(key))
      .map(([, target]) => target.replace(/^\.\//, ""))
      .sort();
    const paths = ((await generate(repo)).modules as GeneratedModule[]).map((module) => module.path).sort();
    expect(paths).toEqual(targets);
  });

  it("lists the exports of dist/ocelle-icon.js in order: the re-export of IconName, the class, then its definition", async () => {
    expect(exportsOf(await generate(repo), "dist/ocelle-icon.js")).toEqual([own("IconName", "dist/icons.js"), own("OcelleIcon", "dist/ocelle-icon.js"), definition("ocelle-icon", "OcelleIcon", "dist/ocelle-icon.js")]);
  });

  it("lists the exports of dist/ocelle-workflow-canvas.js in order: the eleven re-exports of the types, the class, then its definition", async () => {
    const types = [
      "WorkflowCanvasConnection",
      "WorkflowCanvasConnectionRequestDetail",
      "WorkflowCanvasGraph",
      "WorkflowCanvasLayoutEntry",
      "WorkflowCanvasMode",
      "WorkflowCanvasNode",
      "WorkflowCanvasOutcome",
      "WorkflowCanvasPoint",
      "WorkflowCanvasPositionRequestDetail",
      "WorkflowCanvasViewport",
      "WorkflowCanvasViewportRequestDetail",
    ];
    expect(exportsOf(await generate(repo), "dist/ocelle-workflow-canvas.js")).toEqual([
      ...types.map((name) => own(name, "dist/workflow-canvas-types.js")),
      own("OcelleWorkflowCanvas", "dist/ocelle-workflow-canvas.js"),
      definition("ocelle-workflow-canvas", "OcelleWorkflowCanvas", "dist/ocelle-workflow-canvas.js"),
    ]);
  });

  // A characterisation test (tasks.md T006), not red: `normalise` already sorts modules and keys on main.
  it("serialises two runs byte-identically", async () => {
    expect(serialise(await generate(repo))).toBe(serialise(await generate(repo)));
  });
});

// specs/045-manifest-dist-paths FR-003; research.md R-02: a reference to a source that does not exist is a rejection of
// the promise `generate` returns (not a synchronous throw), through the real `existsSync` under packages/elements.
describe("generate(root) on a reference to another source (specs/045-manifest-dist-paths)", () => {
  const withReference = `${element("ocelle-alpha")}export type { M } from "./missing.ts";\n`;

  it("rejects, as a promise, with the missing-source message when ./missing.ts is absent", async () => {
    const dir = root({ "packages/elements/src/ocelle-alpha.ts": withReference });
    const attempts: Promise<Manifest>[] = [];
    expect(() => attempts.push(generate(dir))).not.toThrow();
    const settled = await Promise.resolve(attempts[0]).then(() => undefined, (error: unknown) => error);
    expect(settled).toEqual(new Error('src/ocelle-alpha.ts: reference "./missing.ts" names src/missing.ts, which does not exist'));
  });

  it("maps ./missing.ts to dist/missing.js when the file is present", async () => {
    const dir = root({ "packages/elements/src/ocelle-alpha.ts": withReference, "packages/elements/src/missing.ts": "export type M = string;\n" });
    expect(exportsOf(await generate(dir), "dist/ocelle-alpha.js")).toEqual([
      own("E", "dist/ocelle-alpha.js"),
      own("M", "dist/missing.js"),
      definition("ocelle-alpha", "E", "dist/ocelle-alpha.js"),
    ]);
  });
});

// Phase 1 review round 1 (R1-03, R1-04, R1-05, R1-06): pins the rejection message of `sourcePath` and its anchoring, the
// walk's `package` guard and the keeping of a raw definition export the module has no declaration for.
describe("sourcePath(shipped): what it rejects, and the message (review round 1, R1-03, R1-04)", () => {
  it.each(["src/x.ts", "dist/x.json", "dist/x.js.map"])("rejects %j with the message naming it, not only an Error", (input) => {
    expect(outcome(() => sourcePath(input))).toEqual(new Error(`${input} is not a shipped dist/<p>.js path`));
  });
});

describe("normalise(raw, names, exists): references the walk leaves alone, and exports it keeps (review round 1, R1-05, R1-06)", () => {
  it("leaves a { module, package } reference as given and does not ask exists about it", () => {
    const named = { kind: "js", name: "css", declaration: { name: "css", module: "./x.ts", package: "pkg" } };
    const specifier = { kind: "js", name: "customElement", declaration: { name: "customElement", module: "lit/decorators.js", package: "lit" } };
    const element = rawElement("A", "ocelle-a", { mixins: [{ name: "M", module: "keep.ts", package: "lit" }] });
    const { exists, calls } = recording(["src/ocelle-a.ts"]);
    const out = normalise(rawOf(rawModule("src/ocelle-a.ts", [element], [named, specifier, own("A", "src/ocelle-a.ts")])), [], exists);
    const [module] = out.modules as Json[];
    expect({ exports: module?.exports, mixins: ((module?.declarations ?? []) as Json[])[0]?.mixins, asked: [...new Set(calls)] }).toEqual({
      exports: [named, specifier, own("A", "dist/ocelle-a.js"), definition("ocelle-a", "A", "dist/ocelle-a.js")],
      mixins: [{ name: "M", module: "keep.ts", package: "lit" }],
      asked: ["src/ocelle-a.ts"],
    });
  });

  it("keeps a raw definition export for a tag the module declares no element for, after the definitions it generates", () => {
    const stray = definition("ocelle-gone", "Gone", "src/ocelle-a.ts");
    const raw = rawOf(rawModule("src/ocelle-a.ts", [rawElement("A", "ocelle-a")], [stray, own("A", "src/ocelle-a.ts")]));
    const out = normalise(raw, [], recording(["src/ocelle-a.ts"]).exists);
    expect(exportsOf(out, "dist/ocelle-a.js")).toEqual([own("A", "dist/ocelle-a.js"), definition("ocelle-a", "A", "dist/ocelle-a.js"), definition("ocelle-gone", "Gone", "dist/ocelle-a.js")]);
  });

  it("rejects a named re-export of ../outside.ts as outside src/, not as a package specifier, without asking exists", () => {
    const named = { kind: "js", name: "Outside", declaration: { name: "Outside", module: "../outside.ts" } };
    const { exists, calls } = recording(true);
    expect(() => normalise(rawOf(rawModule("src/ocelle-a.ts", [rawElement("A", "ocelle-a")], [named])), [], exists)).toThrow(new Error('src/ocelle-a.ts: reference "../outside.ts" resolves outside src/'));
    expect(calls).toEqual([]);
  });
});

describe("generate(root) with a field overridden by an internal superclass", () => {
  it("keeps the nearer declaration's metadata and origin beside the disjoint grandbase field", async () => {
    const dir = root({
      "packages/elements/src/ocelle-review.ts": `import { Middle } from "./form-control.ts";
/** Review element.
 * @tagname ocelle-review
 */
export class Review extends Middle {}`,
      "packages/elements/src/form-control.ts": `import { Grand } from "./helpers/grand.ts";
export class Middle extends Grand {
  /** The nearest declaration. */
  override label: string = "near";
}`,
      "packages/elements/src/helpers/grand.ts": `export class Grand {
  /** The deeper declaration. */
  label: string | undefined = "far";
  /** A separate grandbase field. */
  grand: string = "present";
}`,
    });
    const manifest = await generate(dir);
    const published = (manifest.modules as Json[]).map(({ path, declarations }) => ({
      path,
      declarations: (declarations as Json[]).map(({ name, superclass, members }) => ({ name, superclass, members })),
    }));
    expect(published).toEqual([{
      path: "dist/ocelle-review.js",
      declarations: [{
        name: "Review",
        superclass: { name: "Middle", module: "dist/form-control.js" },
        members: [
          {
            name: "label",
            kind: "field",
            description: "The nearest declaration.",
            default: '"near"',
            type: { text: "string" },
            inheritedFrom: { name: "Middle", module: "dist/form-control.js" },
          },
          {
            name: "grand",
            kind: "field",
            description: "A separate grandbase field.",
            default: '"present"',
            type: { text: "string" },
            inheritedFrom: { name: "Grand", module: "dist/helpers/grand.js" },
          },
        ],
      }],
    }]);
  });
});

describe("generate(root) with overlapping inherited manifest rows", () => {
  it("preserves the nearest own rows, their independent kinds and the published override", async () => {
    const dir = root({
      "packages/elements/src/ocelle-review.ts": `import { Middle } from "./form-control.ts";
/** Review element.
 * @tagname ocelle-review
 */
export class Review extends Middle {}`,
      "packages/elements/src/ocelle-direct.ts": `import { Middle } from "./form-control.ts";
/** Direct element.
 * @tagname ocelle-direct
 * @attr {boolean} display-label - The published attribute.
 * @fires {CustomEvent<boolean>} label-changed - The published event.
 */
export class Direct extends Middle {
  /** The published field. */
  override label: string = "direct";
}`,
      "packages/elements/src/form-control.ts": `import { Grand } from "./helpers/grand.ts";
/** Middle.
 * @attr {string} display-label - The nearest attribute.
 * @fires {CustomEvent<string>} label-changed - The nearest event.
 */
export class Middle extends Grand {
  /** The nearest field. */
  override label: string = "near";
}`,
      "packages/elements/src/helpers/grand.ts": `/** Grand.
 * @attr {number} display-label - The deeper attribute.
 * @fires {CustomEvent<number>} label-changed - The deeper event.
 * @attr {boolean} grand-only - A separate attribute.
 * @fires {Event} display-label - An event sharing the attribute name.
 */
export class Grand {
  /** The deeper field. */
  label: string | number = 42;
  /** A separate field. */
  count: number = 1;
}`,
    });
    const manifest = await generate(dir);
    const modules = manifest.modules as Json[];
    const leaves = modules.map(({ path, declarations }) => ({ path, declarations: declarations as Json[] }));
    const superclass = { name: "Middle", module: "dist/form-control.js" };
    expect(leaves.map(({ path, declarations }) => ({
      path, declarations: declarations.map(({ name, superclass }) => ({ name, superclass })),
    }))).toEqual([
      { path: "dist/ocelle-direct.js", declarations: [{ name: "Direct", superclass }] },
      { path: "dist/ocelle-review.js", declarations: [{ name: "Review", superclass }] },
    ]);

    const middle = { name: "Middle", module: "dist/form-control.js" };
    const grand = { name: "Grand", module: "dist/helpers/grand.js" };
    const count = { kind: "field", name: "count", description: "A separate field.", type: { text: "number" }, default: "1", inheritedFrom: grand };
    const separateAttribute = { name: "grand-only", description: "A separate attribute.", type: { text: "boolean" }, inheritedFrom: grand };
    const separateEvent = { name: "display-label", description: "An event sharing the attribute name.", type: { text: "Event" }, inheritedFrom: grand };
    const direct = leaves[0]?.declarations[0];
    const review = leaves[1]?.declarations[0];

    expect(review?.members).toEqual([
      { kind: "field", name: "label", description: "The nearest field.", type: { text: "string" }, default: '"near"', inheritedFrom: middle }, count,
    ]);
    expect.soft(review?.attributes).toEqual([
      { name: "display-label", description: "The nearest attribute.", type: { text: "string" }, inheritedFrom: middle }, separateAttribute,
    ]);
    expect.soft(review?.events).toEqual([
      { name: "label-changed", description: "The nearest event.", type: { text: "CustomEvent<string>" }, inheritedFrom: middle }, separateEvent,
    ]);
    expect({ members: direct?.members, attributes: direct?.attributes, events: direct?.events }).toEqual({
      members: [{ kind: "field", name: "label", description: "The published field.", type: { text: "string" }, default: '"direct"' }, count],
      attributes: [{ name: "display-label", description: "The published attribute.", type: { text: "boolean" } }, separateAttribute],
      events: [{ name: "label-changed", description: "The published event.", type: { text: "CustomEvent<boolean>" } }, separateEvent],
    });
  });
});

describe("generate(root) hosted superclass coverage", () => {
  it("follows a parent-relative import through an ancestor in the same helper file", async () => {
    const dir = root({
      "packages/elements/src/ocelle-review.ts": `import { Middle as Middle } from "./helpers/ocelle-internal.ts";
/** A review element.
 * @tagname ocelle-review
 */
export class Review extends Middle {}`,
      "packages/elements/src/helpers/ocelle-internal.ts": `import { Grand } from "../grand.ts";
export class Local extends Grand {
  /** The same-file property. */
  local: string = "local";
}
export class Middle extends Local {
  /** The immediate property. */
  middle: string = "middle";
}`,
      "packages/elements/src/grand.ts": `export class Grand {
  /** The parent-relative property. */
  grand: string = "grand";
}`,
    });
    const manifest = await generate(dir);
    const modules = manifest.modules as Json[];
    expect(modules.map(({ path, declarations }) => ({
      path,
      declarations: (declarations as Json[]).map(({ name, tagName, superclass, members }) => ({ name, tagName, superclass, members })),
    }))).toEqual([{
      path: "dist/ocelle-review.js",
      declarations: [{
        name: "Review", tagName: "ocelle-review", superclass: { name: "Middle", module: "dist/helpers/ocelle-internal.js" },
        members: [
          { kind: "field", name: "middle", type: { text: "string" }, default: '"middle"', description: "The immediate property.", inheritedFrom: { name: "Middle", module: "dist/helpers/ocelle-internal.js" } },
          { kind: "field", name: "local", type: { text: "string" }, default: '"local"', description: "The same-file property.", inheritedFrom: { name: "Local", module: "dist/helpers/ocelle-internal.js" } },
          { kind: "field", name: "grand", type: { text: "string" }, default: '"grand"', description: "The parent-relative property.", inheritedFrom: { name: "Grand", module: "dist/grand.js" } },
        ],
      }],
    }]);
  });

  it.each([
    { kind: "an alias that changes the declaring name", binding: "Base as Parent", base: "Base", message: "the manifest analyzer cannot link aliased superclass Parent in src/ocelle-review.ts" },
    { kind: "an undeclared import", binding: "Parent", base: "Other", message: "superclass Parent is not declared in src/helpers/base.ts" },
  ])("rejects $kind with its exact diagnostic", async ({ binding, base, message }) => {
    const dir = root({
      "packages/elements/src/ocelle-review.ts": `import { ${binding} } from "./helpers/base.ts";
/** A review element.
 * @tagname ocelle-review
 */
export class Review extends Parent {}`,
      "packages/elements/src/helpers/base.ts": `export class ${base} {}`,
    });
    await expect(generate(dir)).rejects.toThrow(new Error(message));
  });

  function linkedSourceRoot() {
    const dir = root({
      "packages/elements/src/ocelle-review.ts": `import { Base } from "./helpers/reference.ts";
/** A review element.
 * @tagname ocelle-review
 */
export class Review extends Base {}`,
      "packages/elements/src/helpers/base.ts": `export class Base {
  /** A property in the permitted tree. */
  label: string = "inside";
}`,
      "packages/elements/outside.ts": "export class Base {}",
    });
    const pkg = join(dir, "packages/elements");
    return { dir, pkg, link: join(pkg, "src/helpers/reference.ts") };
  }

  it("retains provenance for a linked source resolved inside src", async () => {
    const { symlinkSync } = await import("node:fs");
    const { dir, link } = linkedSourceRoot();
    symlinkSync("base.ts", link);
    const manifest = await generate(dir);
    const modules = manifest.modules as Json[];
    expect(modules.map(({ path, declarations }) => ({ path, members: (declarations as Json[])[0]?.members }))).toEqual([{
      path: "dist/ocelle-review.js",
      members: [{ kind: "field", name: "label", type: { text: "string" }, default: '"inside"', description: "A property in the permitted tree.", inheritedFrom: { name: "Base", module: "dist/helpers/base.js" } }],
    }]);
  });

  it.each([
    { label: "the package parent itself", target: "." },
    { label: "a sibling file outside src", target: "outside.ts" },
  ])("rejects a link that resolves to $label with the source-boundary diagnostic", async ({ target }) => {
    const { symlinkSync } = await import("node:fs");
    const { dir, pkg, link } = linkedSourceRoot();
    symlinkSync(join(pkg, target), link);
    await expect(generate(dir)).rejects.toThrow(new Error("superclass source escapes src/: helpers/reference.ts"));
  });

  it("rejects a duplicate class between selected source modules", async () => {
    const dir = root({
      "packages/elements/src/ocelle-first.ts": "export class Duplicate {}",
      "packages/elements/src/ocelle-second.ts": "export class Duplicate {}",
    });
    await expect(generate(dir)).rejects.toThrow(new Error("ambiguous superclass declaration Duplicate in src/ocelle-first.ts and src/ocelle-second.ts"));
  });

  it("rejects a selected local class that has the same name as an external superclass", async () => {
    const dir = root({
      "packages/elements/src/ocelle-first.ts": `import { External } from "example-external";
export class First extends External {}`,
      "packages/elements/src/ocelle-second.ts": "export class External {}",
    });
    await expect(generate(dir)).rejects.toThrow(new Error("external superclass External conflicts with a selected class"));
  });
});
