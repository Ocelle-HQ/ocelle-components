import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { buildPackage, elements, run } from "./package-build.ts";

// The shipped manifest names shipped modules (specs/045-manifest-dist-paths FR-013, SC-001; research.md R-07): after a
// clean build of the package and `pnpm pack --dry-run --json`, every module path and every `{ module }` without
// `package` of the packed custom-elements.json starts with `dist/` and names a file in the packed list. `dist/` is
// removed first, because the build does not clean it and a stale file could satisfy the test (fork PLAN-FRESH-1-008
// (a)). The prefix check and the counts fail while the manifest names `src/`, `./` and `/src/`; the packed-list check
// alone would hold then, so it comes last.
type Json = Record<string, unknown>;

let packed: readonly string[] = [];
let manifest: Json = {};

beforeAll(async () => {
  rmSync(join(elements, "dist"), { recursive: true, force: true });
  await buildPackage();
  const { stdout } = await run("pnpm", ["pack", "--dry-run", "--json"], { cwd: elements, maxBuffer: 16 * 1024 * 1024 });
  packed = (JSON.parse(stdout) as { files: { path: string }[] }).files.map((file) => file.path);
  manifest = JSON.parse(readFileSync(join(elements, "custom-elements.json"), "utf8")) as Json;
}, 300_000);

/** A `{ module }` reference without `package`, with the key it hangs under and the kind of export it is in, if any. */
interface Reference {
  readonly key: string;
  readonly kind: string | undefined;
  readonly module: string;
  readonly from: string;
}

/** Every object with a string `module` and no `package` under the modules of the manifest. */
function references(): Reference[] {
  const found: Reference[] = [];
  const walk = (value: unknown, key: string, from: string, kind: string | undefined): void => {
    if (Array.isArray(value)) {
      for (const each of value) walk(each, key, from, kind);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    const object = value as Json;
    if (typeof object.module === "string" && typeof object.package !== "string") found.push({ key, kind, module: object.module, from });
    for (const [name, each] of Object.entries(object)) walk(each, name, from, typeof object.kind === "string" ? object.kind : kind);
  };
  for (const module of (manifest.modules ?? []) as Json[]) {
    walk(module.declarations, "declarations", String(module.path), undefined);
    walk(module.exports, "exports", String(module.path), undefined);
  }
  return found;
}

const modulePaths = (): string[] => ((manifest.modules ?? []) as Json[]).map((module) => String(module.path));

describe("the packed custom-elements.json names shipped modules (FR-013, SC-001)", () => {
  it("starts every module path and every module reference with dist/", () => {
    const names = [...modulePaths(), ...references().map((reference) => reference.module)];
    expect(names.filter((name) => !name.startsWith("dist/"))).toEqual([]);
  });

  it("holds SC-001's counts: 52 paths, 52 own-class exports, 12 re-exports, 52 definitions, 75 inheritedFrom, 5 superclass, 47 lit unchanged", () => {
    const all = references();
    const exports = all.filter((reference) => reference.key === "declaration" && reference.kind === "js");
    const superclasses = ((manifest.modules ?? []) as Json[]).flatMap((module) => ((module.declarations ?? []) as Json[]).map((each) => each.superclass as Json | undefined));
    expect({
      paths: modulePaths().length,
      own: exports.filter((reference) => reference.module === reference.from).length,
      reexports: exports.filter((reference) => reference.module !== reference.from).length,
      definitions: all.filter((reference) => reference.key === "declaration" && reference.kind === "custom-element-definition").length,
      inheritedFrom: all.filter((reference) => reference.key === "inheritedFrom").length,
      superclass: all.filter((reference) => reference.key === "superclass").length,
      lit: superclasses.filter((superclass) => superclass?.package === "lit" && superclass.module === undefined).length,
    }).toEqual({ paths: 52, own: 52, reexports: 12, definitions: 52, inheritedFrom: 75, superclass: 5, lit: 47 });
  });

  it("names, for every module path and module reference, a file in the packed list", () => {
    const names = [...new Set([...modulePaths(), ...references().map((reference) => reference.module)])];
    expect(names.filter((name) => !packed.includes(name))).toEqual([]);
  });
});
