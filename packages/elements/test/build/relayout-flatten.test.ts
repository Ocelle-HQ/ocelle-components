// The RISK-009 re-probe (065 design-assurance; research.md R-1 clauses (a)–(d), R-9): the relayout flattens the R-9
// target shapes — one src/shared/ module move, one owned-helper move and one per-element <tag>.styles.ts emission —
// to the flat dist the exports map, the manifest and the packed file list name, with correct specifier and source-map
// rewrites, and the packed file list stays the base build's set plus the sanctioned styles emissions (preservation P1
// restated; operator decision FRESH-1-002(a)). The build itself is the classify() proof: relayout.mjs fails loudly on
// any relative specifier shape it cannot classify, so the build completing is the assertion that classify() accepts
// the shared, owned-helper, styles, component-barrel and root-module shapes. In the elements-build project (not
// mutated), which runs its files one at a time, so two builds never write dist/ at once.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { buildPackage, elements, run } from "./package-build.ts";

const dist = join(elements, "dist");
const src = join(elements, "src");

/** Every non-test, non-story .ts file under `dir`, relative to it, sorted — the module set tsc compiles. */
function sources(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") && !entry.name.endsWith(".stories.ts")) found.push(relative(dir, path).split(sep).join("/"));
    }
  };
  walk(dir);
  return found.sort();
}

/** The flat dist name of a module: its basename, whatever its source directory (R-1: the names are disjoint). */
function flat(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1, -".ts".length);
}

/** The three emissions tsc writes per module (declaration and sourceMap on, no declarationMap: tsconfig.base.json). */
function emissions(name: string): string[] {
  return [".js", ".js.map", ".d.ts"].map((extension) => `dist/${flat(name)}${extension}`);
}

beforeAll(async () => {
  await buildPackage();
}, 300_000);

describe("the RISK-009 re-probe: shared, owned-helper and styles emissions flatten to the flat dist", () => {
  it("removes the dist/components and dist/shared trees and flattens the shared module, the owned helper and the styles emission", () => {
    expect({
      components: existsSync(join(dist, "components")),
      shared: existsSync(join(dist, "shared")),
      sharedModule: existsSync(join(dist, "icons.js")) && existsSync(join(dist, "icons.d.ts")),
      helper: existsSync(join(dist, "spinner.js")) && existsSync(join(dist, "spinner.d.ts")),
      styles: ["ocelle-button.styles.js", "ocelle-button.styles.js.map", "ocelle-button.styles.d.ts"].every((name) => existsSync(join(dist, name))),
      sharedSource: existsSync(join(src, "shared", "icons.ts")) && !existsSync(join(src, "icons.ts")),
      helperSource: existsSync(join(src, "components", "atoms", "ocelle-button", "spinner.ts")) && !existsSync(join(src, "spinner.ts")),
      stylesSource: existsSync(join(src, "components", "atoms", "ocelle-button", "ocelle-button.styles.ts")),
    }).toEqual({ components: false, shared: false, sharedModule: true, helper: true, styles: true, sharedSource: true, helperSource: true, stylesSource: true });
  });

  it("the packed file list is the base build's set plus the sanctioned styles emissions, and nothing else", async () => {
    // The base module set: every compiled src module except the styles modules the probe adds — the sanctioned
    // additions (P1 restated) — and the component barrels, source-only APIs whose emissions the relayout drops with
    // the dist/components/ tree (R-1 clause (d)); the root src/index.ts is a module and ships flat. The root entries
    // follow the package's files field; package.json is always packed.
    const modules = sources(src);
    const barrel = (name: string): boolean => name.startsWith("components/") && name.endsWith("/index.ts");
    const base = modules.filter((name) => !barrel(name) && !name.endsWith(".styles.ts")).flatMap(emissions);
    const styles = modules.filter((name) => name.endsWith(".styles.ts")).flatMap(emissions);
    const licensed = readdirSync(join(elements, "licenses")).map((name) => `licenses/${name}`);
    // The two JSON reads: the package's own files field and pnpm pack --dry-run --json's documented shape, the
    // read pack.test.ts makes of the same output; no validator dependency exists for either (R-11). The files
    // field's two directory entries are expanded: dist/ by the emissions above, licenses/ by the walk above.
    const pkg = JSON.parse(readFileSync(join(elements, "package.json"), "utf8")) as { files: readonly string[] };
    const expected = [...base, ...styles, "dist/browser/ocelle-elements.js", ...licensed, ...pkg.files.filter((entry) => entry !== "dist" && entry !== "licenses"), "package.json"].sort();
    const { stdout } = await run("pnpm", ["pack", "--dry-run", "--json"], { cwd: elements, maxBuffer: 16 * 1024 * 1024 });
    const pack = JSON.parse(stdout) as { files: { path: string }[] };
    expect(pack.files.map((file) => file.path).sort()).toEqual(expected);
  });

  it("the regenerated custom-elements.json is byte-identical to the committed base manifest", async () => {
    const committed = readFileSync(join(elements, "custom-elements.json"));
    await run("node", ["scripts/manifest.ts"], { cwd: elements, maxBuffer: 16 * 1024 * 1024 });
    expect(readFileSync(join(elements, "custom-elements.json")).equals(committed)).toBe(true);
  });

  it("the sanctioned styles emissions are not importable via the exports map", () => {
    // The package's own exports map: the read pack.test.ts and build.test.ts make of the same file.
    const pkg = JSON.parse(readFileSync(join(elements, "package.json"), "utf8")) as { exports: Record<string, string> };
    expect(Object.values(pkg.exports).filter((target) => target.includes(".styles."))).toEqual([]);
  });
});