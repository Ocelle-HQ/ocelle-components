import { cpSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildRepoTree } from "../../lib/plant-repo.ts";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "./workspace.ts";

// The manifest gate in a built plant tree (005 research.md R-06, PLAN-TESTABILITY-1-003; T018): the pass plant
// pass-repository is the configuration set alone, which holds the element source, the generator and the committed
// manifest (R-12). Run as the plant job runs it, `node gates/bin/manifest.ts --root <tmp>` from another directory, it
// exits 0, so a generator that cannot resolve the analyzer from a plant tree (exit 2) fails here.
afterEach(cleanUp);

describe("manifest gate in a plant tree", () => {
  it(
    "exits 0 on pass-repository's temporary repository",
    async () => {
      const into = tempDir("manifest-plant");
      await buildRepoTree(repo, join(repo, "gates/plants/manifest/pass-repository"), into);
      const ran = await runGate("gates/bin/manifest.ts", ["--root", into], { cwd: tempDir("cwd"), env: baseEnv() });
      expect(ran).toEqual({ code: 0, stdout: ["manifest: 53 elements checked, no finding"], stderr: [] });
    },
    120_000,
  );
});

// The analyzer writes `src/` and `/src/` module references (the raw CLI tests below); the generator now writes the shipped
// `dist/` files, which the committed manifest of the gate carries (specs/045-manifest-dist-paths; the generator now writes
// dist/ paths), and a `custom-element-definition` export per element.
const rawModules = { chainGrand: "src/chain/grand.ts", formControl: "src/form-control.ts", formControlSuperclass: "/src/form-control.ts", helpersGrand: "src/helpers/grand.ts" };
const shippedModules = { chainGrand: "dist/chain/grand.js", formControl: "dist/form-control.js", formControlSuperclass: "dist/form-control.js", helpersGrand: "dist/helpers/grand.js" };

function expectedDeclaration(modules = shippedModules) {
  const grandOrigin = { module: modules.chainGrand, name: "Grand" };
  const grand = { name: "grand", description: "The grand property.", type: { text: "string" }, inheritedFrom: grandOrigin };
  return {
    name: "Chain",
    kind: "class",
    tagName: "ocelle-chain",
    customElement: true,
    description: "The chain.",
    superclass: { module: modules.formControlSuperclass, name: "Middle" },
    attributes: [{ ...grand, fieldName: "grand" }],
    members: [
      { name: "middle", kind: "field", description: "The middle property.", type: { text: "string" }, inheritedFrom: { module: modules.formControl, name: "Middle" } },
      { ...grand, kind: "field", privacy: "public", attribute: "grand", reflects: true },
    ],
    events: [{ name: "grand-changed", description: "The grand event.", type: { text: "CustomEvent<string>" }, inheritedFrom: grandOrigin }],
    slots: [],
    cssParts: [],
    cssProperties: [],
  };
}

function chainRoot(): string {
  const root = tempDir("manifest-chain");
  const src = join(root, "packages/elements/src");
  mkdirSync(join(src, "chain"), { recursive: true });
  mkdirSync(join(src, "components/atoms/ocelle-chain"), { recursive: true });
  writeFileSync(join(src, "components/atoms/ocelle-chain/ocelle-chain.ts"), `import { Middle } from "../../../form-control.ts";
/** The chain.
 * @tagname ocelle-chain
 */
export class Chain extends Middle {}
`);
  writeFileSync(join(src, "form-control.ts"), `import { Grand } from "./chain/grand.ts";
/** Middle. */
export class Middle extends Grand {
  /** The middle property. */
  declare middle: string;
}
`);
  writeFileSync(join(src, "chain/grand.ts"), `import { LitElement } from "lit";
/** The grandbase.
 * @fires {CustomEvent<string>} grand-changed - The grand event.
 */
export class Grand extends LitElement {
  static override properties = { grand: { type: String, reflect: true } };
  /** The grand property. */
  declare grand: string;
}
`);
  return root;
}

function writeExpected(root: string, declaration: { readonly name: string; readonly tagName: string } & Record<string, unknown>): void {
  const path = `dist/${declaration.tagName}.js`;
  const expected = {
    schemaVersion: "1.0.0",
    readme: "",
    modules: [{
      kind: "javascript-module",
      path,
      declarations: [declaration],
      exports: [
        { kind: "js", name: declaration.name, declaration: { name: declaration.name, module: path } },
        { kind: "custom-element-definition", name: declaration.tagName, declaration: { name: declaration.name, module: path } },
      ],
    }],
  };
  writeFileSync(join(root, "packages/elements/custom-elements.json"), JSON.stringify(expected));
}

function checkChain(root: string) {
  return runGate("gates/bin/manifest.ts", ["--root", root], { cwd: tempDir("cwd"), env: baseEnv() });
}

function staleFor(tag: string, ...members: readonly string[]) {
  return {
    code: 1,
    stdout: [
      ...members.map((member) => `packages/elements/custom-elements.json: manifest: stale: ${tag}.${member} differs from the generated manifest`),
      `manifest: ${String(members.length)} finding${members.length === 1 ? "" : "s"}; regenerate it with pnpm --filter @ocelle/elements run manifest`,
    ],
    stderr: [],
  };
}

function stale(...members: readonly string[]) {
  return staleFor("ocelle-chain", ...members);
}

async function analyseRaw(root: string) {
  const relative = "packages/elements";
  const cwd = join(root, relative);
  mkdirSync(join(cwd, "scripts"));
  for (const file of ["package.json", "custom-elements-manifest.config.mjs", "scripts/manifest.ts"]) {
    cpSync(join(repo, relative, file), join(cwd, file));
  }
  symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  const ran = await runGate("node_modules/@custom-elements-manifest/analyzer/cem.js",
    ["analyze", "--config", "custom-elements-manifest.config.mjs", "--outdir", "raw"],
    { cwd, env: baseEnv() });
  expect({ code: ran.code, stderr: ran.stderr }).toEqual({ code: 0, stderr: [] });
  return JSON.parse(readFileSync(join(cwd, "raw/custom-elements.json"), "utf8")) as {
    readonly modules: readonly { readonly path: string; readonly declarations: readonly unknown[] }[];
  };
}

describe("manifest gate with two internal superclass levels", () => {
  it("accepts the independently expected complete manifest", async () => {
    const root = chainRoot();
    writeExpected(root, expectedDeclaration());
    expect(await checkChain(root)).toEqual({ code: 0, stdout: ["manifest: 1 element checked, no finding"], stderr: [] });
  });

  it("reports only the missing inherited event", async () => {
    const root = chainRoot();
    writeExpected(root, { ...expectedDeclaration(), events: [] });
    expect(await checkChain(root)).toEqual(stale("event.grand-changed"));
  });

  it("rejects the legacy manifest that omitted all three deeper entries", async () => {
    const root = chainRoot();
    const declaration = expectedDeclaration();
    writeExpected(root, { ...declaration, attributes: [], events: [], members: declaration.members.slice(0, 1) });
    expect(await checkChain(root)).toEqual(stale("attribute.grand", "event.grand-changed", "property.grand"));
  });

  it("records the same transitive origins through the configured raw analyzer CLI", async () => {
    const root = chainRoot();
    const raw = await analyseRaw(root);
    const expected = expectedDeclaration(rawModules);
    expect(raw.modules.find(({ path }) => path === "src/components/atoms/ocelle-chain/ocelle-chain.ts")?.declarations[0]).toMatchObject({
      members: expected.members,
      attributes: expected.attributes,
      events: expected.events,
      superclass: expected.superclass,
    });
  });
});

function overrideRoot(origin: { readonly name: string; readonly module: string }): string {
  const root = tempDir("manifest-override");
  const pkg = join(root, "packages/elements");
  const src = join(pkg, "src");
  mkdirSync(join(src, "helpers"), { recursive: true });
  mkdirSync(join(src, "components/atoms/ocelle-review"), { recursive: true });
  writeFileSync(join(src, "components/atoms/ocelle-review/ocelle-review.ts"), `import { Middle } from "../../../form-control.ts";
/** Review element.
 * @tagname ocelle-review
 */
export class Review extends Middle {}
`);
  writeFileSync(join(src, "form-control.ts"), `import { Grand } from "./helpers/grand.ts";
export class Middle extends Grand {
  /** The nearest declaration. */
  override label: string = "near";
}
`);
  writeFileSync(join(src, "helpers/grand.ts"), `export class Grand {
  /** The deeper declaration. */
  label: string = "far";
}
`);
  const path = "dist/ocelle-review.js";
  writeFileSync(join(pkg, "custom-elements.json"), JSON.stringify({
    schemaVersion: "1.0.0",
    readme: "",
    modules: [{
      kind: "javascript-module",
      path,
      declarations: [{
        name: "Review",
        kind: "class",
        tagName: "ocelle-review",
        customElement: true,
        description: "Review element.",
        superclass: { name: "Middle", module: shippedModules.formControlSuperclass },
        members: [{
          name: "label",
          kind: "field",
          description: "The nearest declaration.",
          default: '"near"',
          type: { text: "string" },
          inheritedFrom: origin,
        }],
        attributes: [],
        events: [],
        slots: [],
        cssParts: [],
        cssProperties: [],
      }],
      exports: [
        { kind: "js", name: "Review", declaration: { name: "Review", module: path } },
        { kind: "custom-element-definition", name: "ocelle-review", declaration: { name: "Review", module: path } },
      ],
    }],
  }));
  return root;
}

describe("manifest gate with an overridden inherited field", () => {
  it("accepts an override attributed to the nearest class", async () => {
    const fixture = overrideRoot({ name: "Middle", module: shippedModules.formControl });
    expect(await checkChain(fixture)).toEqual({ code: 0, stdout: ["manifest: 1 element checked, no finding"], stderr: [] });
  });

  it("reports the stale property when only the override's origin is wrong", async () => {
    const fixture = overrideRoot({ name: "Grand", module: shippedModules.helpersGrand });
    const checked = await checkChain(fixture);
    expect(checked).toEqual({
      code: 1,
      stdout: [
        "packages/elements/custom-elements.json: manifest: stale: ocelle-review.property.label differs from the generated manifest",
        "manifest: 1 finding; regenerate it with pnpm --filter @ocelle/elements run manifest",
      ],
      stderr: [],
    });
  });
});

const middleOwner = { name: "Middle", module: shippedModules.formControl };
const deeperOwner = { name: "Grand", module: shippedModules.helpersGrand };

function documentedOverrideRoot(): string {
  const source = tempDir("manifest-documented-override");
  const src = join(source, "packages/elements/src");
  mkdirSync(join(src, "helpers"), { recursive: true });
  mkdirSync(join(src, "components/atoms/ocelle-review"), { recursive: true });
  writeFileSync(join(src, "components/atoms/ocelle-review/ocelle-review.ts"), `import { Middle } from "../../../form-control.ts";
/** Review element.
 * @tagname ocelle-review
 */
export class Review extends Middle {}
`);
  writeFileSync(join(src, "form-control.ts"), `import { Grand } from "./helpers/grand.ts";
/** Middle.
 * @attr {string} display-label - The nearest attribute.
 * @fires {CustomEvent<string>} label-changed - The nearest event.
 */
export class Middle extends Grand {
  /** The nearest field. */
  override label: string = "near";
}
`);
  writeFileSync(join(src, "helpers/grand.ts"), `/** Grand.
 * @attr {string} display-label - The deeper attribute.
 * @fires {CustomEvent<string>} label-changed - The deeper event.
 */
export class Grand {
  /** The deeper field. */
  label: string | number = 42;
}
`);
  return source;
}

function expectedDocumentedOverride(documentationOwner = middleOwner, middle = middleOwner, superclassModule = shippedModules.formControlSuperclass) {
  return {
    name: "Review",
    kind: "class",
    tagName: "ocelle-review",
    customElement: true,
    description: "Review element.",
    superclass: { name: "Middle", module: superclassModule },
    members: [{
      kind: "field", name: "label", description: "The nearest field.", type: { text: "string" },
      default: '"near"', inheritedFrom: middle,
    }],
    attributes: [{ name: "display-label", description: "The nearest attribute.", type: { text: "string" }, inheritedFrom: documentationOwner }],
    events: [{ name: "label-changed", description: "The nearest event.", type: { text: "CustomEvent<string>" }, inheritedFrom: documentationOwner }],
    slots: [],
    cssParts: [],
    cssProperties: [],
  };
}

describe("manifest provenance when internal bases document the same names", () => {
  it("accepts the nearest attributes, events and field in the normal gate", async () => {
    const source = documentedOverrideRoot();
    writeExpected(source, expectedDocumentedOverride());
    expect(await checkChain(source)).toEqual({ code: 0, stdout: ["manifest: 1 element checked, no finding"], stderr: [] });
  });

  it("rejects the two documentation origins attributed to the deeper class", async () => {
    const source = documentedOverrideRoot();
    writeExpected(source, expectedDocumentedOverride(deeperOwner));
    expect(await checkChain(source)).toEqual(staleFor("ocelle-review", "attribute.display-label", "event.label-changed"));
  });

  it("retains the internal modules and resolves all three rows through the configured raw CLI", async () => {
    const raw = await analyseRaw(documentedOverrideRoot());
    const rawMiddle = { name: "Middle", module: rawModules.formControl };
    const { members, attributes, events, superclass } = expectedDocumentedOverride(rawMiddle, rawMiddle, rawModules.formControlSuperclass);
    expect(raw.modules.map(({ path }) => path).sort()).toEqual([
      "src/components/atoms/ocelle-review/ocelle-review.ts", "src/form-control.ts", "src/helpers/grand.ts",
    ]);
    expect(raw.modules.find(({ path }) => path === "src/components/atoms/ocelle-review/ocelle-review.ts")?.declarations[0]).toMatchObject({
      members, attributes, events, superclass,
    });
  });
});

describe("normal Manifest gate hosted superclass coverage", () => {
  it("uses the existing committed manifest, then reports an incompatible local alias as an invocation error", async () => {
    const source = chainRoot();
    writeExpected(source, expectedDeclaration());
    expect(await checkChain(source)).toEqual({ code: 0, stdout: ["manifest: 1 element checked, no finding"], stderr: [] });
    writeFileSync(join(source, "packages/elements/src/form-control.ts"), `import { Grand as Renamed } from "./chain/grand.ts";
export class Middle extends Renamed {}`);
    expect(await checkChain(source)).toEqual({
      code: 2,
      stdout: [],
      stderr: ["manifest: could not run: the manifest analyzer cannot link aliased superclass Renamed in src/form-control.ts"],
    });
  });
});
