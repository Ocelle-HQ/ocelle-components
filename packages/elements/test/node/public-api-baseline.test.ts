import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { generate, serialise, writeBaseline } from "../../scripts/public-api-baseline.ts";
import { buildPackage } from "../build/package-build.ts";
import type { Baseline } from "../../scripts/public-api-baseline.ts";

// The declaration-surface baseline generator (076 R-05; T005): each entry module's classes plus non-`@internal`
// public types as its sources and `.d.ts` declare them today, cross-checked against the CEM's 12 non-class exports
// (`IconName` plus all 11 `WorkflowCanvas*`), generated deterministically and committed as
// packages/elements/architecture/public-api-baseline.json. The fixture below is a package with one element module, a
// helper module and a hand-written `.d.ts` in the shape `stripInternal` emits.
const repo = fileURLToPath(new URL("../../../..", import.meta.url));

const made: string[] = [];

// The plant tree holds no dist/: the generator cross-checks against the emitted declarations, so the package is
// built once when they are absent (pack.test builds in this project the same way).
beforeAll(async () => {
  if (!existsSync(join(repo, "packages/elements/dist"))) await buildPackage();
}, 300_000);
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A temporary repository root holding the given package files. */
function fixtureRoot(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), "ocelle-baseline-"));
  made.push(root);
  for (const [path, text] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, text);
  }
  return root;
}

const fixtureFiles: Readonly<Record<string, string>> = {
  "packages/elements/src/ocelle-x.ts": [
    'export class OcelleX {}',
    'export type XKind = "a" | "b";',
    "/** @internal An internal detail, never surface. */",
    "export interface XInternal { readonly hidden: string; }",
    "export function helper(): void {}",
    'export type { YName, YHidden } from "./y-types.ts";',
    "",
  ].join("\n"),
  "packages/elements/src/y-types.ts": [
    "export interface YName { readonly visible: string; }",
    "/** @internal Internal. */",
    "export type YHidden = string;",
    "",
  ].join("\n"),
  "packages/elements/dist/ocelle-x.d.ts": [
    'import { LitElement } from "lit";',
    'export type { YName } from "./y-types.ts";',
    'export type XKind = "a" | "b";',
    "export declare class OcelleX extends LitElement {}",
    "",
  ].join("\n"),
};

describe("generate(root) on a fixture package", () => {
  it("baselines the class and the non-@internal public types, resolving re-exports; kill path: a mutation that drops the @internal filter (XInternal/YHidden leak in), that skips re-export resolution (YName missing), or that includes non-class non-type exports (helper)", () => {
    const baseline = generate(fixtureRoot(fixtureFiles));
    expect(baseline).toEqual({
      version: 1,
      modules: [{ module: "src/ocelle-x.ts", class: "OcelleX", publicTypes: ["XKind", "YName"] }],
    });
  });

  it("rejects a .d.ts that does not declare the baseline; kill path: a mutation that skips the .d.ts cross-check", () => {
    const missing = fixtureRoot({
      ...fixtureFiles,
      "packages/elements/dist/ocelle-x.d.ts": [
        'import { LitElement } from "lit";',
        'export type XKind = "a" | "b";',
        "export declare class OcelleX extends LitElement {}",
        "",
      ].join("\n"),
    });
    expect(() => generate(missing)).toThrow(/YName/);
    const extra = fixtureRoot({
      ...fixtureFiles,
      "packages/elements/dist/ocelle-x.d.ts": [
        ...(fixtureFiles["packages/elements/dist/ocelle-x.d.ts"] ?? "").split("\n"),
        'export type Zed = "c";',
      ].join("\n"),
    });
    expect(() => generate(extra)).toThrow(/Zed/);
  });
});

describe("generate(repo) on the repository", () => {
  it("regenerates the committed baseline byte-identically; kill path: a mutation that orders modules or members unstably or embeds a timestamp", () => {
    expect(readFileSync(join(repo, "packages/elements/architecture/public-api-baseline.json"), "utf8")).toBe(serialise(generate(repo)));
  });

  it("cross-checks the CEM's 12 non-class exports against the baseline; kill path: a mutation that checks only the classes, or reads the 11 canvas types from the wrong module", () => {
    const cem = JSON.parse(readFileSync(join(repo, "packages/elements/custom-elements.json"), "utf8")) as {
      readonly modules: readonly { readonly exports?: readonly { readonly kind: string; readonly name: string }[] }[];
    };
    const names = cem.modules.flatMap(({ exports }) => exports ?? []).filter(({ kind, name }) => kind === "js" && !/^Ocelle[A-Z]/.test(name) && !name.startsWith("ocelle-")).map(({ name }) => name).sort();
    const canvas = ["WorkflowCanvasConnection", "WorkflowCanvasConnectionRequestDetail", "WorkflowCanvasGraph", "WorkflowCanvasLayoutEntry", "WorkflowCanvasMode", "WorkflowCanvasNode", "WorkflowCanvasOutcome", "WorkflowCanvasPoint", "WorkflowCanvasPositionRequestDetail", "WorkflowCanvasViewport", "WorkflowCanvasViewportRequestDetail"].sort();
    expect(names).toEqual(["IconName", ...canvas]);
    const baseline = generate(repo);
    const typesOf = (module: string): readonly string[] => {
      const found = baseline.modules.find((entry) => entry.module === `src/${module}.ts`);
      if (found === undefined) throw new Error(`no baseline module ${module}`);
      return found.publicTypes;
    };
    expect(typesOf("ocelle-icon")).toContain("IconName");
    for (const name of canvas) expect(typesOf("ocelle-workflow-canvas")).toContain(name);
  });

  it("carries the 7 root-barrel types the CEM lacks and excludes the @internal members; kill path: a mutation that baselines only CEM-known types or that lets an @internal interface through", () => {
    const baseline = generate(repo);
    const typesOf = (module: string): readonly string[] => typesOfModule(baseline, module);
    expect(typesOf("ocelle-app-shell")).toContain("AppShellTier");
    expect(typesOf("ocelle-breadcrumbs")).toContain("BreadcrumbItem");
    expect(typesOf("ocelle-form-input")).toContain("FormInputType");
    expect(typesOf("ocelle-nav-pill")).toContain("NavPillItem");
    expect(typesOf("ocelle-notice")).toEqual(expect.arrayContaining(["NoticeSize", "NoticeTone"]));
    expect(typesOf("ocelle-step-indicator")).toContain("StepIndicatorStep");
    expect(typesOf("ocelle-segment")).not.toContain("Row");
    expect(typesOf("ocelle-nav-item")).not.toContain("setNavItemPresentation");
  });

  it("baselines every entry module exactly once, with its one class; kill path: a mutation that drops or duplicates a module", () => {
    const baseline = generate(repo);
    const sources = new Set<string>();
    expect(baseline.modules).toHaveLength(53);
    for (const entry of baseline.modules) {
      expect(sources.has(entry.module)).toBe(false);
      sources.add(entry.module);
      expect(entry.class).toMatch(/^Ocelle[A-Z]/);
      expect([...entry.publicTypes].sort()).toEqual([...entry.publicTypes]);
    }
  });
});

describe("writeBaseline(root)", () => {
  it("writes the serialised baseline to packages/elements/architecture/public-api-baseline.json; kill path: a mutation that writes elsewhere or unwritten", () => {
    const root = fixtureRoot(fixtureFiles);
    writeBaseline(root);
    const written = JSON.parse(readFileSync(join(root, "packages/elements/architecture/public-api-baseline.json"), "utf8")) as Baseline;
    expect(written).toEqual(generate(root));
  });
});

/** The public types of one baseline module, or a thrown error naming what is missing. */
function typesOfModule(baseline: Baseline, module: string): readonly string[] {
  const found = baseline.modules.find((entry) => entry.module === `src/${module}.ts`);
  if (found === undefined) throw new Error(`no baseline module ${module}`);
  return found.publicTypes;
}