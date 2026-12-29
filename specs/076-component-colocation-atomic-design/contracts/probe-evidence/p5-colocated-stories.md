# Probe P-5 — co-located element story resolves through the extended glob (RISK-004)

**Question**: Does an element-owned story moved into a component directory under
`packages/elements/src/components/<layer>/<tag>/` resolve through an extended `stories` glob in
`storybook/.storybook/main.ts`, keep its story ID, and leave the total ID set unchanged — and does the build need an
`fs.allow` entry?

**Method**: Same disposable worktree as P-3/P-4 (dependencies already installed; head
`1010cd62405692cfd4e5db97916f7b49c0f34283`; removed after the probe). The P-4 experiment edit was reverted first
(`git checkout storybook/stories/button.stories.ts`). Then: moved `storybook/stories/button.stories.ts` →
`packages/elements/src/components/atoms/button/button.stories.ts` (fixture location; its two element imports
rewritten from `../../packages/elements/src/ocelle-*.ts` to `../../../ocelle-*.ts`); extended the glob to
`stories: ["../stories/*.stories.ts", "../../packages/elements/src/components/**/*.stories.ts"]`; rebuilt with the
workspace's own build script.

**Commands**: `mv` + `sed` (worktree-local); `pnpm run build` (storybook workspace); node one-liner comparing
`storybook/dist/index.json` against the P-4 baseline ID set.

**Expected**: build exit 0; 452 stories; ID set identical to the baseline; the 30 `elements-ocelle-button--*` IDs
present; the moved story indexed from its component location; no `fs.allow` entry required for the build.

**Observed** (all as expected):
- build completed successfully (exit 0) with only the glob edit — no `viteFinal`/`fs.allow` change was needed
  (Vite's `server.fs.allow` is a dev-server restriction; the static build bundles the outside-root import fine).
- 452 stories; ID set set-equal to the P-4 baseline; 30 button story IDs preserved.
- the moved story's index entry carries
  `importPath: "../packages/elements/src/components/atoms/button/button.stories.ts"` — indexed from the component
  location, same ID (`elements-ocelle-button--*`).
- assertion printed `P-5 OK: …` and exited 0.

**Exit**: 0.

**Toolchain**: node v22.22.2 (local; pinned 26.13.0 — differs, noted); pnpm 12.16.1 (matches the `packageManager`
pin); storybook 10.6.5 / `@storybook/html-vite` 10.6.5 (exact pins).

**Isolation**: disposable worktree outside the clone at the base pin; all edits worktree-local and uncommitted;
worktree removed; no product change on the mission branch. Probe head = base head
`1010cd62405692cfd4e5db97916f7b49c0f34283`.

**Limitations**: ONE story moved as a fixture (not the full 45-file element-story co-location); dev-server
`fs.allow` behaviour not exercised (build-only); the same-wave pin updates (`storybook/test/unit/main.test.ts:11`
glob assertion, `storybook/README.md:10` story-location line pinned by `storybook/test/unit/readme.test.ts:20`) are
confirmed necessary by this probe's glob edit but were not themselves re-run here — they are W8 implementation
checks.

**Design consequence**: R-06.1's glob extension is feasible: co-located stories resolve and IDs are invariant under
location. The config-copies gate's `test_pathspec` already matches any depth
(`gates/bin/config-copies.ts:12`), so both story-config copies stay byte-identical.
