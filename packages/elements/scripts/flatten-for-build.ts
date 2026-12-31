// The W2 staging transform (076 tasks T010-T013; contracts/build-mechanism.md § Pipeline; research.md R-03/R-13;
// data-model.md § ShippedMapping): generates the flat build tree the package compiles from, so `dist/` keeps today's
// exact file names and import graph on the nested-capable source tree. `node scripts/flatten-for-build.ts` stages
// packages/elements/src into packages/elements/.staging (gitignored; component barrels, extracted `*.styles.ts`
// files, co-located tests/scenarios/fixtures/stories are never staged); `--staging-dir <path>` stages elsewhere;
// `--fixup-maps` rewrites every emitted `dist/*.js.map` `sources` entry from its staging path to the real source
// path (the inverse of ShippedMapping, the one documented deviation from the flat baseline maps). The staged element
// module of a styled element is reconstructed exactly to its baseline bytes from the styles file's
// `@ocelle-styles-record` header (R-13: the original lit import verbatim + its restore anchor, the
// identifier→fragment map, the anchored fragments); any record mismatch, basename collision or unmapped relative
// specifier is a transform error (non-zero exit, no `dist/` write). Usage:
// node scripts/flatten-for-build.ts [--staging-dir <path>] | --fixup-maps [--staging-dir <path>]
export interface StagedModule {
  /** The real source path, package-relative posix, e.g. `src/components/atoms/button/ocelle-button.ts`. */
  readonly source: string;
  /** The staging-tree path, package-relative posix, e.g. `src/ocelle-button.ts`. */
  readonly staged: string;
}

export interface FlattenOptions {
  /** The package directory (`packages/elements`); its `src` is staged. */
  readonly packageDir: string;
  /** The staging directory; defaults to `<packageDir>/.staging`. */
  readonly stagingDir?: string;
}

export interface FlattenResult {
  /** Every staged module, sorted by staged path. */
  readonly modules: readonly StagedModule[];
}

export interface FixupOptions {
  readonly packageDir: string;
  readonly stagingDir?: string;
  /** The emitted-dist directory; defaults to `<packageDir>/dist`. */
  readonly distDir?: string;
}

export interface MainOptions {
  readonly packageDir?: string;
  readonly stagingDir?: string;
  readonly distDir?: string;
}

/** Stages the package's src tree into the staging directory; throws on a record mismatch, a basename collision or an unmapped specifier. */
export function flattenForBuild(_options: FlattenOptions): FlattenResult {
  return { modules: [] };
}

/** Rewrites every emitted `dist/*.js.map` `sources` entry from its staging path to the real source path; throws when an entry matches no staged module. */
export function fixupMapSources(_options: FixupOptions): void {
  // The sentinel stub is a no-op; the transform lands with the phase's green step.
}

/** CLI: stages the tree (default) or fixes the emitted maps' sources; 0 on success, non-zero on a transform error. */
export function main(_argv: readonly string[], _options?: MainOptions): number {
  return 2;
}

// Stryker disable next-line all: process boundary, covered by test/node/flatten.test.ts
if (import.meta.main) process.exitCode = main(process.argv.slice(2));