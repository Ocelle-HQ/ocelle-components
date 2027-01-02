# Probe P-3 — manifest generator: recursive discovery + flat shipped mapping (RISK-002)

**Question**: Do the research.md R-04 changes — recursive `src/` discovery, any-depth element-module rule
(basename `/^ocelle-[\w-]+\.ts$/`), and `shippedPath` → `dist/<basename>.js` — preserve the manifest contract on a
nested tree, keep the one-definition rule and cross-directory superclass chain working, and leave the preserved
error behaviour intact?

**Method**: Disposable git worktree outside the clone, detached at the mission base (head
`1010cd62405692cfd4e5db97916f7b49c0f34283`; `pnpm install --frozen-lockfile` exit 0; worktree removed after the
probe). THROWAWAY edits to `packages/elements/scripts/manifest.ts`, never committed:
1. `shippedPath` return (`:120`) → `dist/${posix.basename(source, ".ts")}.js`;
2. `selectSources` element discovery (`:297`) → recursive walk of `src/` with the any-depth basename rule;
3. `isElementModule` (`:315-316`) → dropped the `posix.dirname(path) === "src"` condition.

Synthetic fixture root (temp dir): `src/shared/probe-base.ts`; `src/components/atoms/probe-alpha/`
(`ocelle-probe-alpha.ts` extending `ProbeBase` via `../../../shared/probe-base.ts`, private helper
`alpha-description.ts`, `index.ts` barrel); `src/components/molecules/probe-beta/ocelle-probe-beta.ts` extending
`OcelleProbeAlpha` via `../../atoms/probe-alpha/ocelle-probe-alpha.ts` (superclass chain crossing directories).
A driver imported `generate`/`shippedPath`/`serialise` from the edited generator (`node
--experimental-strip-types`) and ran it on the fixture, an empty-element root, and the unmigrated worktree tree.
Note: `pnpm` 12.16.1 added an `@pnpm/exe` entry to the worktree lockfile's `packageManagerDependencies` during
install (local-pnpm artifact, confined to the disposable worktree, never committed).

**Commands**: `node --experimental-strip-types p3-driver.mjs` (assertions inline; exit 0 only on the expected
observations).

**Expected**: fixture manifest modules exactly `["dist/ocelle-probe-alpha.js","dist/ocelle-probe-beta.js"]` (flat
basenames, no nested path or shared-module leak); one `custom-element-definition` per element agreeing with the tag;
beta inherits `label` (from shared base) and `alphaValue` (from alpha) across the directories; empty-element root
throws `no element module packages/elements/src/ocelle-*.ts under <root>`; `shippedPath("../../outside.ts", …)`
throws `resolves outside src/`; on the unmigrated flat tree the edited generator reproduces the committed
`custom-elements.json` byte-for-byte.

**Observed** (all as expected):
- modules `[{path: "dist/ocelle-probe-alpha.js", defs: ["ocelle-probe-alpha"], members: ["alphaValue","label"]},
  {path: "dist/ocelle-probe-beta.js", defs: ["ocelle-probe-beta"], members: ["betaValue","alphaValue","label"]}]`;
  no `src/components` or `shared/probe-base` string anywhere in the manifest.
- both preserved errors thrown with the expected messages; regenerated unmigrated-tree manifest `===` committed
  `packages/elements/custom-elements.json` (byte-identical).
- driver printed `P-3 OK: …` and exited 0.

**Exit**: 0.

**Toolchain**: node v22.22.2 with `--experimental-strip-types` (local; pinned 26.13.0 — differs, noted; the
generator itself is pinned-TypeScript source executed unmodified except the three throwaway edits); pnpm 12.16.1
(matches the `packageManager` pin); `@custom-elements-manifest/analyzer` 0.11.0 and `typescript` 6.0.3 from the
worktree install.

**Isolation**: disposable worktree outside the clone at the base pin; throwaway edits uncommitted; worktree removed
(`git worktree remove --force`); no product change on the mission branch. Probe head = base head
`1010cd62405692cfd4e5db97916f7b49c0f34283` (detached; edits never committed).

**Limitations**: mechanics probe on a 2-element fixture plus an unmigrated-tree regeneration check. The full-tree
byte-identical regeneration on the MIGRATED tree remains the wave W3 implementation-phase stop condition and is
deliberately not recorded as a design-time pending probe. The manifest plants (`gates/plants/manifest/`, 15 cases —
research.md R-04 and `contracts/manifest-mapping.md` agree on 15, and the pinned tree holds 15 plant directories;
an earlier revision of this parenthetical claimed the artifacts said 14 — corrected per round-1 finding
PLAN-CORRECTNESS-1-008) were not run here; plant behaviour on the nested tree is a W3 check. Round-1 addition:
extracted styles files (`ocelle-<t>.styles.ts`, FR-004/R-13) never enter the generator's inputs — the element
regex `/^ocelle-[\w-]+\.ts$/` (`:46`) excludes dotted basenames and styles modules are never superclass sources
(`visit`/`load`, `:268-296`; `isElementModule`, `:314-316`) — so the recursive-discovery change is unaffected by
the styles extraction (verified against the generator's filters).

**Design consequence**: R-04 is feasible as designed. One coupling reported as a plan finding (F-3):
`gates/bin/manifest.ts:109` derives no-description finding locations from `sourcePath`
(`packages/elements/scripts/manifest.ts:124-128`), the strict inverse `dist/<p>.js` → `src/<p>.ts`; under the
basename mapping the same contract mandates, that inverse returns a flat `src/<basename>.ts` that does not exist in
the nested tree, so `contracts/manifest-mapping.md`'s claim that finding locations "become the nested source path
automatically" is false while the gate stays "unchanged". W3 must resolve the inverse (e.g. recursive
basename→source lookup) so locations name real files.
