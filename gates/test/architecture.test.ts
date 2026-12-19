import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../bin/architecture.ts";
import type { Io } from "../lib/cli.ts";

// The architecture gate (076 T006-T019, contracts/architecture-gate.md), in process on fixture roots: one root per
// branch of R1-R8, its exit code and its findings. The spawn-based plants cannot give the gate's own source mutant
// coverage; Stryker reads only in-process tests, so every branch below is exercised through run() here. The fixture
// is the smallest tree that satisfies every rule: three elements over two layers, one shared module, barrels equal
// to the CEM class plus the baseline's public types.
const inventoryPath = "packages/elements/architecture/inventory.json";
const baselinePath = "packages/elements/architecture/public-api-baseline.json";

function classOf(tag: string): string {
  return tag.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join("");
}

/** The barrel that matches the CEM class plus, for the tag the baseline names, its public types. */
function barrel(tag: string, publicTypes = false): string {
  return `export class ${classOf(tag)} {}\n${publicTypes ? `export type { ${classOf(tag)}Props } from "./${tag}.ts";\n` : ""}`;
}

/** The passing tree: every rule satisfied, every record consistent with the scan. */
function baseTree(): Record<string, string> {
  const element = (tag: string, layer: string, body: string): Record<string, string> => ({
    [`packages/elements/src/components/${layer}/${tag}/${tag}.ts`]: body,
    [`packages/elements/src/components/${layer}/${tag}/index.ts`]: barrel(tag, tag === "ocelle-atom-a"),
  });
  return {
    ...element("ocelle-atom-a", "atoms", "export class OcelleAtomA {}\n"),
    ...element("ocelle-atom-b", "atoms", "export class OcelleAtomB {}\n"),
    ...element("ocelle-mol-a", "molecules", 'export class OcelleMolA {}\nimport { util } from "../../../shared/util.ts";\n'),
    "packages/elements/src/shared/util.ts": "export const util = 1;\n",
    [inventoryPath]: JSON.stringify({
      elements: [
        { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] },
        { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
        {
          tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"],
          imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [],
        },
      ],
      shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
    }, null, 2),
    [baselinePath]: JSON.stringify({ modules: [{ module: "src/ocelle-atom-a.ts", publicTypes: ["OcelleAtomAProps"] }] }, null, 2),
  };
}

const made: string[] = [];

function fixture(files: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), "architecture-gate-"));
  made.push(root);
  for (const [path, text] of Object.entries({ ...baseTree(), ...files })) {
    const full = join(root, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  return root;
}

function gate(root: string): { code: number; out: readonly string[]; err: readonly string[] } {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = { cwd: root, env: {}, out: (line) => out.push(line), err: (line) => err.push(line) };
  const code = run(["--root", root], io);
  return { code, out, err };
}

function has(err: readonly string[], fragment: string): boolean {
  return err.some((line) => line.includes(fragment));
}

afterEach(() => {
  for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("architecture gate", () => {
  it("checks a consistent tree with no finding", () => {
    expect(gate(fixture())).toEqual({ code: 0, out: ["architecture: 3 elements checked, no finding"], err: [] });
  });

  it("names the missing inventory and the broken ones", () => {
    const missing = fixture();
    rmSync(join(missing, inventoryPath));
    expect(gate(missing).err[0]).toBe("architecture: could not run: packages/elements/architecture/inventory.json is missing");
    const notJson = fixture({ [inventoryPath]: "{ not json" });
    expect(gate(notJson).err[0]).toContain("is not JSON");
    const notShape = fixture({ [inventoryPath]: "[]" });
    expect(gate(notShape).err[0]).toContain("is not a valid inventory");
    const noElements = fixture({ [inventoryPath]: JSON.stringify({ shared: [] }) });
    expect(gate(noElements).err[0]).toContain("is not a valid inventory");
  });

  it("names the missing source tree and the missing or broken baseline", () => {
    const noSrc = fixture();
    rmSync(join(noSrc, "packages/elements/src"), { recursive: true, force: true });
    expect(gate(noSrc).err[0]).toContain("packages/elements/src is missing");
    const noBaseline = fixture();
    rmSync(join(noBaseline, baselinePath));
    expect(gate(noBaseline).err[0]).toContain("public-api-baseline.json is missing");
    const brokenBaseline = fixture({ [baselinePath]: "[1," });
    expect(gate(brokenBaseline).err[0]).toContain("public-api-baseline.json is not JSON");
  });

  it("reads a null baseline as no modules, not as a crash", () => {
    const result = gate(fixture({ [baselinePath]: "null" }));
    expect(result.code).toBe(1);
    expect(has(result.out, "barrel")).toBe(true);
  });

  it("filters non-object inventory entries instead of reading them as records", () => {
    for (const entry of [null, "ocelle-atom-a", []] as const) {
      const root = fixture({
        [inventoryPath]: JSON.stringify({
          elements: [entry, { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] }],
          shared: [],
        }),
      });
      const result = gate(root);
      expect(has(result.out, "an element record has no tag")).toBe(false);
    }
  });

  it("drops baseline entries that are not objects and public types that are not all strings", () => {
    const entries = fixture({
      [baselinePath]: JSON.stringify({ modules: [null, "src/ocelle-atom-a.ts", 7, { module: "src/ocelle-atom-a.ts", publicTypes: ["OcelleAtomAProps"] }] }),
    });
    expect(gate(entries).code).toBe(0);
    const types = fixture({
      [baselinePath]: JSON.stringify({ modules: [{ module: "src/ocelle-atom-a.ts", publicTypes: [1, "OcelleAtomAProps"] }] }),
    });
    const typesResult = gate(types);
    expect(typesResult.code).toBe(1);
    expect(typesResult.out[0]).toContain("baseline members: OcelleAtomAProps");
  });

  it("walks directories in name order and skips links", () => {
    const root = fixture();
    symlinkSync(join(root, "packages/elements/src/shared/util.ts"), join(root, "packages/elements/src/shared/link.ts"));
    expect(gate(root).code).toBe(0);
  });

  it("places a file under components into its tag's directory (R1)", () => {
    const result = gate(fixture({ "packages/elements/src/components/ocelle-atom-a.ts": "export class OcelleAtomA {}\n" }));
    expect(result.code).toBe(1);
    expect(result.out[0]).toBe("packages/elements/src/components/ocelle-atom-a.ts: architecture: placement: ocelle-atom-a.ts belongs in packages/elements/src/components/atoms/ocelle-atom-a/");
  });

  it("names a private import of another component's module (R2)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport "../../molecules/ocelle-mol-a/ocelle-mol-a.ts";\n',
    }));
    expect(result.code).toBe(1);
    expect(result.out).toHaveLength(4);
    expect(result.out[0]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: private-import: ocelle-atom-a imports ocelle-mol-a's private module packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts");
  });

  it("names an upward implementation edge and exempts the side-effect one (R3)", () => {
    const upward = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { OcelleMolA } from "../../molecules/ocelle-mol-a/ocelle-mol-a.ts";\n',
    }));
    expect(has(upward.out, "layer-direction")).toBe(true);
    const registration = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport "../../molecules/ocelle-mol-a/ocelle-mol-a.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "registration", target: "components/molecules/ocelle-mol-a/ocelle-mol-a.ts" }] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
    }));
    expect(has(registration.out, "layer-direction")).toBe(false);
  });

  it("names a cycle once (R4)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport "../../atoms/ocelle-atom-b/index.ts";\n',
      "packages/elements/src/components/atoms/ocelle-atom-b/ocelle-atom-b.ts": 'export class OcelleAtomB {}\nimport "../../atoms/ocelle-atom-a/index.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "components/atoms/ocelle-atom-b/index.ts" }], declaredEdges: [{ target: "ocelle-atom-b", justification: "barrel" }] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [{ kind: "implementation", target: "components/atoms/ocelle-atom-a/index.ts" }], declaredEdges: [{ target: "ocelle-atom-a", justification: "barrel" }] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
    }));
    expect(result.code).toBe(1);
    expect(result.out).toHaveLength(2);
    expect(result.out[0]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: cycle: cycle ocelle-atom-a -> ocelle-atom-b -> ocelle-atom-a");
  });

  it("names an edge with no declared edge and an empty justification, and not a declared one (R5)", () => {
    const withImport = { "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { OcelleAtomB } from "../../atoms/ocelle-atom-b/index.ts";\n' };
    const inventory = (declaredEdges: unknown): string => JSON.stringify({
      elements: [
        { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "components/atoms/ocelle-atom-b/index.ts" }], declaredEdges },
        { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
        { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
      ],
      shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
    });
    expect(has(gate(fixture({ ...withImport })).out, "undeclared-edge")).toBe(true);
    expect(has(gate(fixture({ ...withImport, [inventoryPath]: inventory([{ target: "ocelle-atom-b", justification: "" }]) })).out, "undeclared-edge")).toBe(true);
    expect(has(gate(fixture({ ...withImport, [inventoryPath]: inventory([{ target: "ocelle-atom-b", justification: "the registration surface names it" }]) })).out, "undeclared-edge")).toBe(false);
  });

  it("names a shared module importing a component (R6)", () => {
    const result = gate(fixture({ "packages/elements/src/shared/util.ts": 'export const util = 1;\nimport "../components/atoms/ocelle-atom-a/ocelle-atom-a.ts";\n' }));
    expect(result.code).toBe(1);
    expect(result.out).toHaveLength(2);
    expect(result.out[0]).toBe("packages/elements/src/shared/util.ts: architecture: shared-boundary: util.ts imports component ocelle-atom-a");
  });

  it("names a barrel whose export set differs from the CEM class plus baseline members (R7)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/index.ts": 'export class OcelleAtomA {}\nexport { OcelleAtomA as Atom } from "./ocelle-atom-a.ts";\nexport declare const AtomAProps: number;\n',
    }));
    expect(result.code).toBe(1);
    expect(result.out).toHaveLength(2);
    expect(result.out[0]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/index.ts: architecture: barrel: export set differs from the CEM class plus the baseline members: Atom, AtomAProps, OcelleAtomAProps");
  });

  it("names every stale inventory record shape (R8)", () => {
    const base = JSON.parse(baseTree()[inventoryPath] ?? "") as { elements: Record<string, unknown>[]; shared: Record<string, unknown>[] };
    const variants: readonly [string, (elements: Record<string, unknown>[]) => void, string][] = [
      ["a record with no tag", (elements) => elements.push({ layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", imports: [] }), "an element record has no tag"],
      ["a record recorded twice", (elements) => elements.push(structuredClone({ tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] })), "recorded more than once"],
      ["a record with no dir or layer", (elements) => elements.push({ tag: "ocelle-ghost", imports: [] }), "the record has no dir or layer"],
      ["a record whose dir is not a component directory", (elements) => elements.push({ tag: "ocelle-ghost", layer: "atoms", dir: "src/ghost", imports: [] }), "is not a component directory"],
      ["a record whose layer disagrees with its directory", (elements) => elements.push({ tag: "ocelle-atom-a", layer: "molecules", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] }), "disagrees with its directory placement"],
      ["a record whose dir does not exist", (elements) => elements.push({ tag: "ocelle-ghost", layer: "atoms", dir: "src/components/atoms/ocelle-ghost", imports: [] }), "does not exist"],
      ["a record whose owned file does not exist", (elements) => elements.push({ tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["gone.ts"], imports: [] }), "owned file gone.ts does not exist"],
      ["a record whose imports disagree with the scan", (elements) => { const mol = elements.find((record) => record.tag === "ocelle-mol-a"); if (mol !== undefined) mol.imports = []; }, "imports disagree with the source scan"],
    ];
    for (const [, mutate, message] of variants) {
      const elements = structuredClone(base.elements);
      mutate(elements);
      const result = gate(fixture({ [inventoryPath]: JSON.stringify({ elements, shared: base.shared }) }));
      expect(has(result.out, message)).toBe(true);
    }
  });

  it("names a missing record, an unowned list and stale shared consumers (R8)", () => {
    const base = JSON.parse(baseTree()[inventoryPath] ?? "") as { elements: Record<string, unknown>[]; shared: Record<string, unknown>[] };
    const missingRecord = gate(fixture({ [inventoryPath]: JSON.stringify({ elements: base.elements.slice(0, 1), shared: base.shared }) }));
    expect(has(missingRecord.out, "missing record for ocelle-atom-b")).toBe(true);
    const unowned = gate(fixture({ [inventoryPath]: JSON.stringify({ elements: base.elements, shared: base.shared, unowned: ["src/orphan.ts", "src/orphan2.ts"] }) }));
    expect(has(unowned.out, "unowned files recorded: src/orphan.ts, src/orphan2.ts")).toBe(true);
    const consumers = gate(fixture({ [inventoryPath]: JSON.stringify({ elements: base.elements, shared: [{ path: "shared/util.ts", consumers: [] }] }) }));
    expect(has(consumers.out, "consumers disagree with the source scan")).toBe(true);
    const noConsumers = gate(fixture({ [inventoryPath]: JSON.stringify({ elements: base.elements, shared: [{ path: "src/shared/util.ts" }] }) }));
    expect(has(noConsumers.out, "a shared record has no path or consumers")).toBe(true);
  });

  it("keeps a specifier that resolves inside the tree and records it against an empty record", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport "../../../outside.ts";\nimport "./styles.css";\n',
    }));
    expect(result.code).toBe(1);
    expect(result.out[0]).toContain("imports disagree with the source scan");
  });

  // Mutation-kill fixtures for the scanner's source surface (S076 review round 2): each shapes a specifier or tree
  // the scan must read exactly one way, so a mutant that changes the reading flips the assertion below.

  it("skips a symlinked shared module instead of scanning it (R6)", () => {
    const root = fixture({
      "packages/elements/src/shared/imports.ts": 'export const x = 1;\nimport "../components/atoms/ocelle-atom-a/ocelle-atom-a.ts";\n',
    });
    symlinkSync(join(root, "packages/elements/src/shared/imports.ts"), join(root, "packages/elements/src/shared/link.ts"));
    const result = gate(root);
    expect(result.out[0]).toBe("packages/elements/src/shared/imports.ts: architecture: shared-boundary: imports.ts imports component ocelle-atom-a");
  });

  it("reads every specifier shape the scanner's pattern mirrors", () => {
    const shapes: readonly [string, string][] = [
      ["star-as with two spaces before as", 'import *  as ns from "../../../shared/util.ts";\n'],
      ["star-as with two spaces after as", 'import * as  ns from "../../../shared/util.ts";\n'],
      ["star-as with a multi-character name", 'import * as ns from "../../../shared/util.ts";\n'],
      ["star-as with a one-character name", 'import * as n from "../../../shared/util.ts";\n'],
      ["from without a space before its quote", 'import { util } from"../../../shared/util.ts";\n'],
      ["from without a space at all", 'import { util }from"../../../shared/util.ts";\n'],
      ["a default import clause", 'import utilDefault from "../../../shared/util.ts";\n'],
      ["a type import without a space after type", 'import type{ util } from"../../../shared/util.ts";\n'],
      ["import without a space before its clause", 'import{ util } from "../../../shared/util.ts";\n'],
    ];
    for (const [name, line] of shapes) {
      const result = gate(fixture({
        "packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts": `export class OcelleMolA {}\n${line}`,
      }));
      expect({ shape: name, code: result.code }).toEqual({ shape: name, code: 0 });
    }
  });

  it("does not read a quoted word after type as a specifier", () => {
    const result = gate(fixture({
      "packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts": 'export class OcelleMolA {}\nimport type"from" "../../../shared/util.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: [] }],
      }),
    }));
    expect(result.code).toBe(0);
  });

  it("ignores a bare specifier that names a component path", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { x } from "components/atoms/ocelle-atom-b/index.ts";\n',
    }));
    expect(result.code).toBe(0);
  });

  it("names a namespace import of a private module under its implementation kind", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport * as ns from "../../atoms/ocelle-atom-b/ocelle-atom-b.ts";\nimport utilDefault from "../../atoms/ocelle-atom-b/ocelle-atom-b.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "ocelle-atom-b" }] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
    }));
    expect(has(result.out, "imports disagree")).toBe(false);
    expect(has(result.out, "private-import")).toBe(true);
  });

  it("reads barrel export shapes the export patterns mirror (R7)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/index.ts":
        "export class OcelleAtomA {}\n" +
        'export  { OcelleAtomAProps } from "./ocelle-atom-a.ts";\n' +
        'export type  { OcelleAtomAProps2 } from "./ocelle-atom-a.ts";\n' +
        "export {}\n" +
        "export const  AtomAConst = 1;\n" +
        "export  const AtomADouble = 2;\n" +
        "export declare  const AtomADeclare = 3;\n" +
        'export { OcelleAtomAProps   as OcelleAtomAProps3 } from "./ocelle-atom-a.ts";\n' +
        'export { OcelleAtomAProps4 as  OcelleAtomAProps4 } from "./ocelle-atom-a.ts";\n',
      [baselinePath]: JSON.stringify({ modules: [{ module: "src/ocelle-atom-a.ts", publicTypes: ["OcelleAtomAProps", "OcelleAtomAProps2", "OcelleAtomAProps3", "OcelleAtomAProps4", "AtomAConst", "AtomADouble", "AtomADeclare"] }] }),
    }));
    expect(result.code).toBe(0);
  });

  it("does not read a stray file in a layer directory as a component", () => {
    const result = gate(fixture({ "packages/elements/src/components/notes.txt": "notes\n", "packages/elements/src/components/atoms/notes.txt": "notes\n" }));
    expect(result.code).toBe(0);
  });

  it("classifies a ./-prefixed component specifier after stripping its run", () => {
    const result = gate(fixture({
      "packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts": 'export class OcelleMolA {}\nimport { OcelleAtomB } from "./atoms/ocelle-atom-b/index.ts";\n',
    }));
    expect(has(result.out, "undeclared-edge")).toBe(true);
  });

  it("names a cycle through a shared module (R4/R6)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { util } from "../../../shared/util.ts";\n',
      "packages/elements/src/shared/util.ts": 'export const util = 1;\nimport "../components/atoms/ocelle-atom-a/ocelle-atom-a.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-atom-a", "ocelle-mol-a"] }],
      }),
    }));
    expect(result.out).toHaveLength(3);
    expect(result.out[0]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: cycle: cycle ocelle-atom-a -> shared/util.ts -> ocelle-atom-a");
    expect(result.out[1]).toBe("packages/elements/src/shared/util.ts: architecture: shared-boundary: util.ts imports component ocelle-atom-a");
  });

  it("normalizes dot and empty segments away in relative targets", () => {
    const result = gate(fixture({
      "packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts": 'export class OcelleMolA {}\nimport { util } from "../../.././shared/util.ts";\nimport { util } from "../../../shared//util.ts";\n',
    }));
    expect(result.code).toBe(0);
  });

  it("drops a specifier whose target empties the source tree", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { x } from "../../../..";\n',
    }));
    expect(result.code).toBe(0);
  });

  it("names a private import whose target omits the file extension (R2)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts": 'export class OcelleMolA {}\nimport { util } from "../../../shared/util.ts";\nimport { B } from "../../atoms/ocelle-atom-b";\n',
    }));
    expect(result.code).toBe(1);
    expect(has(result.out, "private-import")).toBe(true);
  });

  it("names a missing component directory per record instead of walking components (R8)", () => {
    const root = fixture();
    rmSync(join(root, "packages/elements/src/components"), { recursive: true, force: true });
    const result = gate(root);
    expect(result.code).toBe(1);
    expect(has(result.out, "does not exist")).toBe(true);
  });

  it("skips a barrel edge for private-import but still names it undeclared (R2/R5)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts": 'export class OcelleMolA {}\nimport { util } from "../../../shared/util.ts";\nimport { B } from "../atoms/ocelle-atom-b/index.ts";\n',
    }));
    expect(result.out).toHaveLength(3);
    expect(result.out[0]).toBe("packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts: architecture: undeclared-edge: ocelle-mol-a imports ocelle-atom-b with no declared edge");
  });

  it("ignores an implementation edge that names the importing component itself (R3/R5)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { A } from "atoms/ocelle-atom-a/ocelle-atom-a.ts";\n',
    }));
    expect(result.code).toBe(0);
  });

  it("names an upward edge once per key however many imports repeat it (R3/R5)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { B } from "../molecules/ocelle-mol-a/index.ts";\nimport { B } from "../molecules/ocelle-mol-a/index.ts";\n',
    }));
    expect(result.out).toHaveLength(4);
    expect(result.out[0]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: layer-direction: ocelle-atom-a (atoms) imports ocelle-mol-a (molecules), which flows upward");
    expect(result.out[1]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: undeclared-edge: ocelle-atom-a imports ocelle-mol-a with no declared edge");
  });

  it("keeps a same-layer duplicate edge out of the direction rule (R3)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { B } from "../atoms/ocelle-atom-b/index.ts";\nimport { B } from "../atoms/ocelle-atom-b/index.ts";\n',
    }));
    expect(result.out).toHaveLength(3);
    expect(result.out[0]).toBe("packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: undeclared-edge: ocelle-atom-a imports ocelle-atom-b with no declared edge");
  });

  it("names each cycle of a two-cycle fan once (R4)", () => {
    const result = gate(fixture({
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-atom-c", layer: "atoms", dir: "src/components/atoms/ocelle-atom-c", owned: ["ocelle-atom-c.ts", "index.ts"], imports: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { B } from "../atoms/ocelle-atom-c/ocelle-atom-c.ts";\nimport { C } from "../atoms/ocelle-atom-b/ocelle-atom-b.ts";\n',
      "packages/elements/src/components/atoms/ocelle-atom-b/ocelle-atom-b.ts": 'export class OcelleAtomB {}\nimport { A } from "../atoms/ocelle-atom-a/ocelle-atom-a.ts";\n',
      "packages/elements/src/components/atoms/ocelle-atom-c/ocelle-atom-c.ts": 'export class OcelleAtomC {}\nimport { A } from "../atoms/ocelle-atom-a/ocelle-atom-a.ts";\n',
      "packages/elements/src/components/atoms/ocelle-atom-c/index.ts": "export class OcelleAtomC {}\n",
    }));
    const cycles = result.out.filter((line) => line.includes("cycle"));
    expect(cycles).toHaveLength(2);
    expect(cycles[0]).toContain("cycle ocelle-atom-a -> ocelle-atom-b -> ocelle-atom-a");
    expect(cycles[1]).toContain("cycle ocelle-atom-a -> ocelle-atom-c -> ocelle-atom-a");
  });

  it("names undeclared edges in sorted key order (R5)", () => {
    const result = gate(fixture({
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [{ kind: "implementation", target: "components/molecules/ocelle-mol-a/index.ts" }] },
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "components/molecules/ocelle-mol-a/index.ts" }] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
      "packages/elements/src/components/atoms/ocelle-atom-b/ocelle-atom-b.ts": 'export class OcelleAtomB {}\nimport { A } from "../../molecules/ocelle-mol-a/index.ts";\n',
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { A } from "../../molecules/ocelle-mol-a/index.ts";\n',
    }));
    expect(result.out).toHaveLength(5);
    expect(result.out[2]).toContain("ocelle-atom-a imports ocelle-mol-a with no declared edge");
    expect(result.out[3]).toContain("ocelle-atom-b imports ocelle-mol-a with no declared edge");
  });

  it("reads a baseline entry without public types as an empty member list (R7)", () => {
    const result = gate(fixture({ [baselinePath]: JSON.stringify({ modules: [{ module: "src/ocelle-atom-a.ts", publicTypes: ["OcelleAtomAProps"] }, { module: "src/ocelle-atom-b.ts" }] }) }));
    expect(result.code).toBe(0);
  });

  it("names a baseline public type the barrel does not export (R7)", () => {
    const result = gate(fixture({ "packages/elements/src/components/atoms/ocelle-atom-a/index.ts": "export class OcelleAtomA {}\n" }));
    expect(result.code).toBe(1);
    expect(has(result.out, "barrel")).toBe(true);
  });

  it("names each non-component directory shape once (R8)", () => {
    const result = gate(fixture({
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-d", layer: "atoms", dir: "src/components/ocelle-atom-d", owned: [], imports: [] },
          { tag: "ocelle-atom-e", layer: "atoms", dir: "x/components/ocelle-atom-e", owned: [], imports: [] },
          { tag: "ocelle-atom-f", layer: "atoms", dir: "src/x/components/ocelle-atom-f", owned: [], imports: [] },
          { tag: "ocelle-atom-g", layer: "atoms", dir: "src/components/ocelle-atom-g/x/y", owned: [], imports: [] },
          { tag: "ocelle-atom-h", layer: "atoms", dir: "src/components/atoms/ocelle-atom-h", imports: [] },
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
      "packages/elements/src/components/atoms/ocelle-atom-h/ocelle-atom-h.ts": "export class OcelleAtomH {}\n",
      "packages/elements/src/components/atoms/ocelle-atom-h/index.ts": "export class OcelleAtomH {}\n",
    }));
    expect(result.out).toHaveLength(7);
    expect(result.out[0]).toContain("stale record for ocelle-atom-d: layer atoms disagrees with its directory placement ocelle-atom-d");
    expect(result.out[1]).toContain("stale record for ocelle-atom-d: dir src/components/ocelle-atom-d does not exist");
    expect(result.out[2]).toContain("stale record for ocelle-atom-e: dir x/components/ocelle-atom-e is not a component directory");
    expect(result.out[3]).toContain("stale record for ocelle-atom-f: dir src/x/components/ocelle-atom-f is not a component directory");
    expect(result.out[4]).toContain("stale record for ocelle-atom-g: layer atoms disagrees with its directory placement ocelle-atom-g");
    expect(result.out[5]).toContain("stale record for ocelle-atom-g: dir src/components/ocelle-atom-g/x/y does not exist");
  });

  it("records a side-effect import of an element module as registration (R8)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport "../ocelle-atom-b/ocelle-atom-b.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "registration", target: "ocelle-atom-b" }] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-mol-a"] }],
      }),
    }));
    expect(result.code).toBe(0);
    expect(has(result.out, "imports disagree")).toBe(false);
  });

  it("sorts fresh edges by target then kind (R8)", () => {
    const result = gate(fixture({
      "packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts": 'export class OcelleAtomA {}\nimport { util } from "../../../shared/util.ts";\nimport "../ocelle-atom-b/ocelle-atom-b.ts";\n',
      [inventoryPath]: JSON.stringify({
        elements: [
          { tag: "ocelle-atom-a", layer: "atoms", dir: "src/components/atoms/ocelle-atom-a", owned: ["ocelle-atom-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }, { kind: "registration", target: "ocelle-atom-b" }] },
          { tag: "ocelle-atom-b", layer: "atoms", dir: "src/components/atoms/ocelle-atom-b", owned: ["ocelle-atom-b.ts", "index.ts"], imports: [] },
          { tag: "ocelle-mol-a", layer: "molecules", dir: "src/components/molecules/ocelle-mol-a", owned: ["ocelle-mol-a.ts", "index.ts"], imports: [{ kind: "implementation", target: "shared/util.ts" }], declaredEdges: [] },
        ],
        shared: [{ path: "src/shared/util.ts", consumers: ["ocelle-atom-a", "ocelle-mol-a"] }],
      }),
    }));
    expect(has(result.out, "imports disagree")).toBe(false);
  });

  it("drops a non-object shared record instead of reading it (R8)", () => {
    const base = JSON.parse(baseTree()[inventoryPath] ?? "") as { elements: Record<string, unknown>[] };
    const result = gate(fixture({ [inventoryPath]: JSON.stringify({ elements: base.elements, shared: [42] }) }));
    expect(result.code).toBe(0);
  });
});