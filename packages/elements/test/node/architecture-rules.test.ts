import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { Io } from "../../../../gates/lib/cli.ts";

// Red-first rule tests for the architecture gate scaffold (076-ands-m01-component-architecture T003;
// contracts/architecture-gate.md; gates/test/manifest.test.ts precedent). The gate binary
// `gates/bin/architecture.ts` does not exist until T006 lands it, so this suite is red on every case today:
// the dynamic-import guard below throws the exit-2 could-not-run shape naming the missing gate, which is the
// documented red reason — chosen over a static import so the failure reads as "the gate is missing" (a
// controlled Error in the contract's own cause shape) rather than a raw ERR_MODULE_NOT_FOUND import error.
//
// What the suite pins for T006:
// - the finding line `<location>: architecture: <rule>: <message>` with rule ids `placement`, `private-import`,
//   `layer-direction`, `cycle`, `undeclared-edge`, `shared-boundary`, `barrel`, `inventory` (R1–R8);
// - the exit contract: 0 = one summary line `architecture: <n> elements checked, no finding`;
//   1 = one line per finding then `architecture: <n> finding(s)`; 2 = one stderr line
//   `architecture: could not run: <cause>` and nothing on stdout;
// - each rule fires alone on its planted violation (the fixture keeps every other rule quiet, and the
//   inventory stays consistent with the planted tree except in the R8 case — the plants contract's
//   "no extra stale-inventory finding" rule).
//
// The fixture is a minimal synthetic root (three elements, two atoms and one molecule, plus one shared
// module), not the repository tree: the real tree is unmigrated and the gate is red on it by design, so the
// rule shapes must be defined against a tree the gate can pass. The `imports`/`declaredEdges` item shapes
// follow contracts/component-inventory.md (kind, target, justification); T004 owns the generator and T005
// the baseline file — the fixture pins only what the gate consumes, and T006 must satisfy these shapes.
const repo = fileURLToPath(new URL("../../../..", import.meta.url));
const gateEntry = new URL("../../../../gates/bin/architecture.ts", import.meta.url);
const inventoryPath = "packages/elements/architecture/inventory.json";
const baselinePath = "packages/elements/architecture/public-api-baseline.json";
const srcRoot = "packages/elements/src";
const atomADir = "packages/elements/src/components/atoms/ocelle-atom-a";
const atomBDir = "packages/elements/src/components/atoms/ocelle-atom-b";
const molADir = "packages/elements/src/components/molecules/ocelle-mol-a";
const atomAImpl = `${atomADir}/ocelle-atom-a.ts`;
const atomAIndex = `${atomADir}/index.ts`;
const atomBImpl = `${atomBDir}/ocelle-atom-b.ts`;
const molAImpl = `${molADir}/ocelle-mol-a.ts`;
const sharedControl = "packages/elements/src/shared/control.ts";
const made: string[] = [];

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** The gate's `run`, or the exit-2 could-not-run shape naming the missing gate binary (T006 lands it). */
async function gateRun(root: string): Promise<{ readonly code: number; readonly out: readonly string[]; readonly err: readonly string[] }> {
  if (!existsSync(fileURLToPath(gateEntry))) {
    throw new Error(`architecture: could not run: gates/bin/architecture.ts is missing`);
  }
  // Dynamic import, not static: gates/bin/architecture.ts does not exist until T006 lands it, so a static
  // import would fail this file's load with ERR_MODULE_NOT_FOUND instead of the documented red reason.
  const { run } = (await import(gateEntry.href)) as { readonly run: (argv: readonly string[], io: Io) => Promise<number> };
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = { cwd: repo, env: {}, out: (line) => out.push(line), err: (line) => err.push(line) };
  const code = await run(["--root", root], io);
  return { code, out, err };
}

type Json = Record<string, unknown>;

/** The fixture's inventory.json object. */
function inventory(): Json {
  return {
    version: 1,
    base: "0000000000000000000000000000000000000000",
    elements: [
      {
        tag: "ocelle-atom-a",
        layer: "atoms",
        dir: "src/components/atoms/ocelle-atom-a",
        owned: ["index.ts", "ocelle-atom-a.ts", "ocelle-atom-a.styles.ts"],
        publicMembers: ["OcelleAtomA"],
        imports: [{ kind: "implementation", target: "shared/control.ts" }],
        declaredEdges: [],
        composition: [],
        ambiguous: null,
      },
      {
        tag: "ocelle-atom-b",
        layer: "atoms",
        dir: "src/components/atoms/ocelle-atom-b",
        owned: ["index.ts", "ocelle-atom-b.ts", "ocelle-atom-b.styles.ts"],
        publicMembers: ["OcelleAtomB"],
        imports: [],
        declaredEdges: [],
        composition: [],
        ambiguous: null,
      },
      {
        tag: "ocelle-mol-a",
        layer: "molecules",
        dir: "src/components/molecules/ocelle-mol-a",
        owned: ["index.ts", "ocelle-mol-a.ts"],
        publicMembers: ["OcelleMolA"],
        imports: [{ kind: "implementation", target: "components/atoms/ocelle-atom-a/index.ts" }],
        declaredEdges: [{ kind: "implementation", target: "ocelle-atom-a", justification: "The molecule composes the atom." }],
        composition: [],
        ambiguous: null,
      },
    ],
    shared: [{ path: "src/shared/control.ts", consumers: ["ocelle-atom-a"] }],
    unowned: [],
  };
}

/** The element record at `index` of the fixture inventory; throws when the fixture is shorter than expected. */
function elementAt(inv: Json, index: number): Json {
  const element = (inv.elements as Json[])[index];
  if (element === undefined) throw new Error(`inventory element ${String(index)} is missing`);
  return element;
}

/** The fixture's declaration-surface baseline (shape provisional; T005 owns the generator, R7 consumes it). */
function baseline(): Json {
  return {
    version: 1,
    modules: [
      { module: "src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts", members: ["OcelleAtomA"] },
      { module: "src/components/atoms/ocelle-atom-b/ocelle-atom-b.ts", members: ["OcelleAtomB"] },
      { module: "src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts", members: ["OcelleMolA"] },
    ],
  };
}

const styles = `export const styles = ".host { display: block; }";\n`;

/** The fixture tree: three elements, one shared module, a consistent inventory and baseline. */
function fixture(): Record<string, string> {
  return {
    [atomAIndex]: `export { OcelleAtomA } from "./ocelle-atom-a.ts";\n`,
    [atomAImpl]: `import { base } from "../../../shared/control.ts";\n\nexport class OcelleAtomA extends HTMLElement {}\n\nvoid base;\n`,
    [`${atomADir}/ocelle-atom-a.styles.ts`]: styles,
    [`${atomBDir}/index.ts`]: `export { OcelleAtomB } from "./ocelle-atom-b.ts";\n`,
    [atomBImpl]: `export class OcelleAtomB extends HTMLElement {}\n`,
    [`${atomBDir}/ocelle-atom-b.styles.ts`]: styles,
    [`${molADir}/index.ts`]: `export { OcelleMolA } from "./ocelle-mol-a.ts";\n`,
    [molAImpl]: `import { OcelleAtomA } from "../../atoms/ocelle-atom-a/index.ts";\n\nexport class OcelleMolA extends HTMLElement {}\n\nvoid OcelleAtomA;\n`,
    [sharedControl]: `export const base = "base";\n`,
    [inventoryPath]: `${JSON.stringify(inventory(), null, 2)}\n`,
    [baselinePath]: `${JSON.stringify(baseline(), null, 2)}\n`,
  };
}

/** A temporary root holding the fixture tree, `changes` written over them (null removes). */
function root(changes: Readonly<Record<string, string | null>> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-architecture-gate-"));
  made.push(dir);
  for (const [path, text] of Object.entries({ ...fixture(), ...changes })) {
    if (text === null) rmSync(join(dir, path), { recursive: true, force: true });
    else {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
  }
  return dir;
}

describe("architecture gate on a root", () => {
  it("exits 0 with one summary line on a consistent tree", async () => {
    // Kill path: a gate that reports findings on a consistent fixture (false positives on any rule, or a
    // wrong summary noun/count) fails this assertion; the exact summary line is part of the exit-0 contract.
    expect(await gateRun(root())).toEqual({ code: 0, out: ["architecture: 3 elements checked, no finding"], err: [] });
  });

  it("reports an orphan component-specific file outside its component directory as one placement finding (R1)", async () => {
    // Kill path: a gate whose R1 check only validates files the inventory owns, ignoring orphan
    // component-specific files outside any tag directory, emits no finding and fails the exit-1 assertion.
    const ran = await gateRun(root({ [`${srcRoot}/components/ocelle-atom-a.styles.ts`]: styles }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/components/ocelle-atom-a.styles.ts: architecture: placement: ocelle-atom-a.styles.ts belongs in ${atomADir}/`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports a component importing another component's private module as one private-import finding (R2)", async () => {
    // Kill path: a gate whose R2 check accepts any cross-component import whose target component matches a
    // declared edge (edge checked by tag alone, module never compared to the target's barrel) emits no
    // finding. The inventory records the planted edge so only R2 can fire.
    const inv = inventory();
    const mol = elementAt(inv, 2);
    (mol.imports as Json[])[0] = { kind: "implementation", target: "ocelle-atom-a" };
    const ran = await gateRun(root({
      [inventoryPath]: `${JSON.stringify(inv, null, 2)}\n`,
      [molAImpl]: `import { OcelleAtomA } from "../../atoms/ocelle-atom-a/ocelle-atom-a.ts";\n\nexport class OcelleMolA extends HTMLElement {}\n\nvoid OcelleAtomA;\n`,
    }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts: architecture: private-import: ocelle-mol-a imports ocelle-atom-a's private module ${atomADir}/ocelle-atom-a.ts`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports an atom importing a molecule as one layer-direction finding (R3)", async () => {
    // Kill path: a gate whose R3 check skips edges that carry a declaration (declaration consulted as a
    // direction exemption) emits no finding for a declared upward edge; the edge is declared so R5 stays
    // quiet and R3 must name the source tag, the target tag and their layers.
    const inv = inventory();
    const atomA = elementAt(inv, 0);
    (atomA.imports as Json[]).push({ kind: "implementation", target: "components/molecules/ocelle-mol-a/index.ts" });
    (atomA.declaredEdges as Json[]).push({ kind: "implementation", target: "ocelle-mol-a", justification: "Upward for the rule test only." });
    const ran = await gateRun(root({
      [inventoryPath]: `${JSON.stringify(inv, null, 2)}\n`,
      [atomAImpl]: `import { base } from "../../../shared/control.ts";\nimport { OcelleMolA } from "../../molecules/ocelle-mol-a/index.ts";\n\nexport class OcelleAtomA extends HTMLElement {}\n\nvoid base;\nvoid OcelleMolA;\n`,
    }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: layer-direction: ocelle-atom-a (atoms) imports ocelle-mol-a (molecules), which flows upward`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports a two-component cycle as one cycle finding naming the member tags in order (R4)", async () => {
    // Kill path: a gate whose R4 check breaks at the first edge it revisits without printing the full member
    // order, or whose cycle detection excludes same-layer edges (treating them as R5-only), emits no
    // finding. Both edges are declared and same-layer, so R3 and R5 stay quiet and R4 must fire alone.
    const inv = inventory();
    const atomA = elementAt(inv, 0);
    const atomB = elementAt(inv, 1);
    (atomA.imports as Json[]).push({ kind: "implementation", target: "components/atoms/ocelle-atom-b/index.ts" });
    (atomA.declaredEdges as Json[]).push({ kind: "implementation", target: "ocelle-atom-b", justification: "Same-layer cycle for the rule test only." });
    (atomB.imports as Json[]).push({ kind: "implementation", target: "components/atoms/ocelle-atom-a/index.ts" });
    (atomB.declaredEdges as Json[]).push({ kind: "implementation", target: "ocelle-atom-a", justification: "Same-layer cycle for the rule test only." });
    const ran = await gateRun(root({
      [inventoryPath]: `${JSON.stringify(inv, null, 2)}\n`,
      [atomAImpl]: `import { base } from "../../../shared/control.ts";\nimport { OcelleAtomB } from "../../atoms/ocelle-atom-b/index.ts";\n\nexport class OcelleAtomA extends HTMLElement {}\n\nvoid base;\nvoid OcelleAtomB;\n`,
      [atomBImpl]: `import { OcelleAtomA } from "../../atoms/ocelle-atom-a/index.ts";\n\nexport class OcelleAtomB extends HTMLElement {}\n\nvoid OcelleAtomA;\n`,
    }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/components/atoms/ocelle-atom-a/ocelle-atom-a.ts: architecture: cycle: cycle ocelle-atom-a -> ocelle-atom-b -> ocelle-atom-a`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports an undeclared downward cross-component edge as one undeclared-edge finding (R5)", async () => {
    // Kill path: a gate whose R5 check only demands declarations for same-layer edges (reading R-04 as a
    // same-layer rule) emits no finding for an undeclared downward edge; the edge is downward so R3 stays
    // quiet and the finding must name the edge and its missing declaration.
    const inv = inventory();
    const mol = elementAt(inv, 2);
    (mol.imports as Json[]).push({ kind: "implementation", target: "components/atoms/ocelle-atom-b/index.ts" });
    const ran = await gateRun(root({
      [inventoryPath]: `${JSON.stringify(inv, null, 2)}\n`,
      [molAImpl]: `import { OcelleAtomA } from "../../atoms/ocelle-atom-a/index.ts";\nimport { OcelleAtomB } from "../../atoms/ocelle-atom-b/index.ts";\n\nexport class OcelleMolA extends HTMLElement {}\n\nvoid OcelleAtomA;\nvoid OcelleAtomB;\n`,
    }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/components/molecules/ocelle-mol-a/ocelle-mol-a.ts: architecture: undeclared-edge: ocelle-mol-a imports ocelle-atom-b with no declared edge`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports a shared module importing a component as one shared-boundary finding (R6)", async () => {
    // Kill path: a gate whose R6 check only inspects shared modules the inventory lists under `shared`
    // paths of the tree it regenerated (a stale-consumer exemption) emits no finding when the importing
    // shared module gains a component import; the target component is a leaf of the fixture, so no cycle
    // (R4) and no other rule can fire.
    const ran = await gateRun(root({
      [sharedControl]: `import { OcelleAtomB } from "../components/atoms/ocelle-atom-b/index.ts";\n\nexport const base = "base";\n`,
    }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/shared/control.ts: architecture: shared-boundary: control.ts imports component ocelle-atom-b`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports a barrel exporting a member beyond the CEM class plus the baseline members as one barrel finding (R7)", async () => {
    // Kill path: a gate whose R7 check compares the barrel only against the CEM class (ignoring the frozen
    // baseline) or only against the inventory's publicMembers without reading the barrel misses the extra
    // export; the differing member name must appear in the finding.
    const ran = await gateRun(root({
      [atomAIndex]: `export { OcelleAtomA } from "./ocelle-atom-a.ts";\nexport const extra = 1;\n`,
    }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/src/components/atoms/ocelle-atom-a/index.ts: architecture: barrel: export set differs from the CEM class plus the baseline members: extra`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it("reports an inventory whose layer disagrees with the directory placement as one inventory finding (R8)", async () => {
    // Kill path: a gate whose R8 check verifies only element presence and the owned list (layer field
    // never compared to the directory's layer segment) emits no finding for a mismatched layer; the stale
    // record must be named at the inventory.
    const inv = inventory();
    elementAt(inv, 0).layer = "molecules";
    const ran = await gateRun(root({ [inventoryPath]: `${JSON.stringify(inv, null, 2)}\n` }));
    expect(ran).toEqual({
      code: 1,
      out: [
        `packages/elements/architecture/inventory.json: architecture: inventory: stale record for ocelle-atom-a: layer molecules disagrees with its directory placement atoms`,
        "architecture: 1 finding",
      ],
      err: [],
    });
  });

  it.each([
    { label: "the inventory is missing", changes: { [inventoryPath]: null }, cause: `${inventoryPath} is missing` },
    { label: "the inventory is not JSON", changes: { [inventoryPath]: "{\n" }, cause: `${inventoryPath} is not JSON` },
    { label: "the element source is missing", changes: { [srcRoot]: null }, cause: `${srcRoot} is missing` },
  ])("exits 2 with one could-not-run line when $label", async ({ changes, cause }) => {
    // Kill path: a gate that turns an unreadable input into a finding (exit 1) or into a thrown error
    // outside the contract fails the exact { code, out, err } assertion; stdout must stay empty for exit 2.
    const ran = await gateRun(root(changes));
    expect(ran).toEqual({ code: 2, out: [], err: [`architecture: could not run: ${cause}`] });
  });
});