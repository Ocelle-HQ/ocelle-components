# Quickstart — 045 manifest dist paths

1. `pnpm --filter @ocelle/elements run manifest`, then `git diff --stat packages/elements/custom-elements.json`. Every
   `path` and `module` is `dist/*.js`, and each module has one `custom-element-definition` export.
2. Run it again: `git diff` is empty (SC-005).
3. `pnpm exec vitest run --project elements-node packages/elements/test/node/manifest.test.ts` is green (US1, US2).
4. `pnpm exec vitest run --project elements-build packages/elements/test/build/manifest-paths.test.ts` is green (FR-013, SC-001).
5. `pnpm run gate:manifest` passes. `pnpm run gate:plants -- --affected <base> --list` selects the manifest plants, and
   `pnpm run gate:plants` shows the three new plants as expected and the others unchanged (SC-004). `gates/bin/plants.ts`
   has no `--only` flag.
