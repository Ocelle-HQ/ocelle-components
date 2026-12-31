// The global setup of the elements-browser project (005 research.md R-11, T015): builds, into a per-run temporary
// directory and never into a package's dist/ (PLAN-FRESH-1-007), what the strict-CSP fixture pages load:
// - the browser build, with the package's own vite.browser.config.ts and only its output directory replaced:
//   `<dir>/dist/browser/ocelle-elements.js`;
// - for US1 scenario 10, two test-only bundles of the module build, each made the way a bundler host makes one: the
//   module build (flatten-for-build stages the src tree, `tsc` compiles the staging tree, into `<dir>/host/module/`), and a host whose own
//   node_modules links `lit` to the package's dependency, bundled by Vite twice from two entries into
//   `<dir>/bundles/bundle-a.js` and `bundle-b.js`, each with its own copy of Lit (production build, the default
//   conditions). Each entry records the `OcelleIcon` class its copy of the module build exported on
//   `globalThis.ocelleBundles` and its `OcelleBrandMark` class on `globalThis.ocelleMarks`, in load order, so the test
//   can tell which class the registry kept for each element;
// - for 011's mixed-copy card page (research.md R-05), a third test-only bundle of the module build's
//   `ocelle-card.js` alone, with its own copy of Lit, into `<dir>/bundles/card-bundle.js`; it records the `OcelleCard`
//   class it defined on `globalThis.ocelleCards`, so the page can tell its card from the browser build's;
// - for User Story 3, the test host's file: test/fixtures/test-host.ts bundled by Vite with its own copy of Lit (the
//   package's pinned dependency, production build) into `<dir>/test-host/ocelle-test-host.js`, one self-contained
//   module that imports nothing and does not import the browser build (spec § The strict-CSP fixture, FR-023);
// - since 009 (US1 scenario 4, research.md R-07): the test-only slotted controls of the focus handover,
//   test/fixtures/shadow-controls.ts bundled by Vite into `<dir>/test-controls/ocelle-test-controls.js`, one module
//   that imports nothing;
// - since 009 phase 4 (US3 scenario 12, research.md R-13): the test-only slotted elements of list-detail's intrinsic
//   sizes, test/fixtures/list-detail-controls.ts bundled the same way into
//   `<dir>/test-controls/ocelle-test-list-detail.js`;
// - since 019 (T079): the overflow-region module's block-axis test host, test/fixtures/overflow-host-block.ts bundled
//   the same way, with its own copy of Lit, into `<dir>/test-controls/ocelle-test-overflow-block.js`.
// - for the plant rows of test/browser/plants.test.ts (specs/010-feedback-forms contracts/testing.md § Plants; T016):
//   test/browser/plants-entry.ts, which defines each notice plant under its tag, bundled the same way into
//   `<dir>/plants/ocelle-plants.js`.
// The directory, or the reason the builds failed, is provided to the tests, which report it: a failed build is a
// failing test of its own, and every page then lacks the scripts it loads.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import type { TestProject } from "vitest/node";

/** What the global setup built: the directory, or the reason it could not build. */
export type Built = { readonly dir: string } | { readonly problem: string };

declare module "vitest" {
  export interface ProvidedContext {
    elementsFixture: Built;
  }
}

const elements = fileURLToPath(new URL("../..", import.meta.url));
const repo = fileURLToPath(new URL("../../../..", import.meta.url));

/** The browser build into `<dir>/dist`, with the package's configuration. */
async function browserBuild(dir: string): Promise<void> {
  await build({ configFile: join(elements, "vite.browser.config.ts"), root: elements, logLevel: "error", build: { outDir: join(dir, "dist") } });
}

/** Emits the package modules — from the W2 staging tree (076 contracts/build-mechanism.md § Pipeline, tasks T012) —
 * and resolves Lit exactly as a package consumer does. */
function moduleBuild(dir: string): string {
  const host = join(dir, "host");
  const staging = join(dir, "staging");
  const staged = spawnSync(process.execPath, [join(elements, "scripts", "flatten-for-build.ts"), "--staging-dir", staging], {
    cwd: elements,
    encoding: "utf8",
  });
  if (staged.status !== 0) throw new Error(`flatten-for-build exited ${String(staged.status)}: ${staged.stdout}${staged.stderr}`);
  // The tmp staging tree sits outside every package, so tsc's walk-up resolution finds neither an ESM
  // `package.json` nor a `node_modules` there (TS2307/TS2688 + TS1287/TS1295); give the tree both — the
  // same ones the in-package `.staging` tree resolves through — before compiling it.
  writeFileSync(join(staging, "package.json"), JSON.stringify({ type: "module" }));
  const dirNm = join(dir, "node_modules");
  mkdirSync(dirNm, { recursive: true });
  symlinkSync(realpathSync(join(elements, "node_modules", "lit")), join(dirNm, "lit"), "dir");
  symlinkSync(realpathSync(join(repo, "node_modules", "@types")), join(dirNm, "@types"), "dir");
  const tsconfig = join(dir, "tsconfig.module.json");
  writeFileSync(
    tsconfig,
    JSON.stringify({
      extends: join(elements, "tsconfig.build.json"),
      compilerOptions: { rootDir: join(staging, "src"), outDir: join(host, "module"), declaration: false, sourceMap: false },
      include: [join(staging, "src")],
    }),
  );
  const tsc = join(repo, "node_modules", "typescript", "bin", "tsc");
  const args = [tsc, "-p", tsconfig];
  const ran = spawnSync(process.execPath, args, { cwd: elements, encoding: "utf8" });
  if (ran.status !== 0) throw new Error(`tsc exited ${String(ran.status)}: ${ran.stdout}${ran.stderr}`);
  mkdirSync(join(host, "node_modules"), { recursive: true });
  symlinkSync(realpathSync(join(elements, "node_modules", "lit")), join(host, "node_modules", "lit"), "dir");
  return host;
}

/** Bundles the emitted module build for the mixed-copy fixtures. */
async function moduleBundles(dir: string, host: string): Promise<void> {
  for (const name of ["a", "b"]) {
    const entry = join(host, `entry-${name}.js`);
    writeFileSync(
      entry,
      'import * as elements from "./module/index.js";\n(globalThis.ocelleBundles ??= []).push(elements.OcelleIcon);\n(globalThis.ocelleMarks ??= []).push(elements.OcelleBrandMark);\n',
    );
    await build({
      configFile: false,
      root: host,
      logLevel: "error",
      // A host's production bundle: Lit's production build, whatever NODE_ENV the test runner set.
      resolve: { conditions: ["module", "browser", "production"] },
      build: { outDir: join(dir, "bundles"), emptyOutDir: false, minify: false, lib: { entry, formats: ["es"], fileName: () => `bundle-${name}.js` } },
    });
  }
  // 011's mixed-copy page (research.md R-05): the card entry point alone, as a bundler host ships it.
  const card = join(host, "entry-card.js");
  writeFileSync(card, 'import { OcelleCard } from "./module/ocelle-card.js";\n(globalThis.ocelleCards ??= []).push(OcelleCard);\n');
  await build({
    configFile: false,
    root: host,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: { outDir: join(dir, "bundles"), emptyOutDir: false, minify: false, lib: { entry: card, formats: ["es"], fileName: () => "card-bundle.js" } },
  });
}

export const anchoredPopoverBundle = "test-host/anchored-popover.js";

/** Bundles the actual emitted individual package entry and its external fixture script. */
export async function buildAnchoredPopoverFixture(dir: string, emittedHost?: string): Promise<boolean> {
  const host = emittedHost ?? moduleBuild(dir);
  const entryPoint = "ocelle-anchored-popover.js";
  // The initial phase-base replay predates this entry. Preserve the shared build for every existing fixture.
  if (!existsSync(join(host, "module", entryPoint))) return false;

  const entry = join(host, "entry-anchored-popover.js");
  const fixture = join(elements, "test", "browser", "fixtures", "anchored-popover.ts");
  writeFileSync(entry, `import "./module/${entryPoint}";\nimport ${JSON.stringify(fixture)};\n`);
  await build({
    configFile: false,
    root: host,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: {
      outDir: join(dir, "test-host"),
      emptyOutDir: false,
      lib: { entry, formats: ["es"], fileName: () => "anchored-popover.js" },
    },
  });
  return true;
}

/** The test host's file into `<dir>/test-host`, Lit bundled. */
async function testHost(dir: string): Promise<void> {
  await build({
    configFile: false,
    root: elements,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: {
      outDir: join(dir, "test-host"),
      emptyOutDir: false,
      minify: false,
      lib: { entry: join(elements, "test", "fixtures", "test-host.ts"), formats: ["es"], fileName: () => "ocelle-test-host.js" },
    },
  });
}

/** The plant bundle into `<dir>/plants`, Lit bundled. */
async function plants(dir: string): Promise<void> {
  await build({
    configFile: false,
    root: elements,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: {
      outDir: join(dir, "plants"),
      emptyOutDir: false,
      minify: false,
      lib: { entry: join(elements, "test", "browser", "plants-entry.ts"), formats: ["es"], fileName: () => "ocelle-plants.js" },
    },
  });
}

/** The test-only slotted controls' file into `<dir>/test-controls`. */
async function testControls(dir: string): Promise<void> {
  await build({
    configFile: false,
    root: elements,
    logLevel: "error",
    build: {
      outDir: join(dir, "test-controls"),
      emptyOutDir: false,
      minify: false,
      lib: { entry: join(elements, "test", "fixtures", "shadow-controls.ts"), formats: ["es"], fileName: () => "ocelle-test-controls.js" },
    },
  });
  await build({
    configFile: false,
    root: elements,
    logLevel: "error",
    build: {
      outDir: join(dir, "test-controls"),
      emptyOutDir: false,
      minify: false,
      lib: { entry: join(elements, "test", "fixtures", "list-detail-controls.ts"), formats: ["es"], fileName: () => "ocelle-test-list-detail.js" },
    },
  });
  // Since 019 (T079): the overflow-region module's block-axis test host, with its own copy of Lit.
  await build({
    configFile: false,
    root: elements,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: {
      outDir: join(dir, "test-controls"),
      emptyOutDir: false,
      minify: false,
      lib: { entry: join(elements, "test", "fixtures", "overflow-host-block.ts"), formats: ["es"], fileName: () => "ocelle-test-overflow-block.js" },
    },
  });
}

export default async function setup(project: TestProject): Promise<() => void> {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-elements-fixture-"));
  try {
    await browserBuild(dir);
    const host = moduleBuild(dir);
    await moduleBundles(dir, host);
    await testHost(dir);
    await buildAnchoredPopoverFixture(dir, host);
    await plants(dir);
    await testControls(dir);
    project.provide("elementsFixture", { dir });
  } catch (error) {
    project.provide("elementsFixture", { problem: error instanceof Error ? error.message : String(error) });
  }
  return () => {
    rmSync(dir, { recursive: true, force: true });
  };
}
