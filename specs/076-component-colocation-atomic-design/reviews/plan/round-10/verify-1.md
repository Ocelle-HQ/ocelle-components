---
input_digest: be4c99e75a3e4741b5d161a363ab789f93aa41508d25510110f1d84be897055b
refute_digest: de93e17fb726e2def444c60ffa5f01787728109d8bf4cb31323199887059af3e
---

# Squad round 10: verify 1

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-10-002 | resolved | The research.md R-05 detection note (round-10 fix at c96cd76ba) now scopes the TS2307 claim with the wildcard-asset exception: it names both moved-test rows exactly — test/link.test.ts:6 (`../../tokens/fonts/SchibstedGrotesk-wght.woff2?url`, W4/T020) and test/personal-rail.test.ts:7 (`./browser/fixtures/rail-items.css?raw`, W7/T030) — and cites vite/client.d.ts:249/254's `*?raw`/`*?url` wildcards; both source citations verified against the tree (vite/client.d.ts:249 `declare module '*?raw'`, :254 `declare module '*?url'`; the two test lines match). Independent probe at HEAD: breaking the woff2 `?url` specifier, root `tsc -p tsconfig.json --noEmit` exits 0 with zero errors — TS2307 cannot fire, so the exception is factually right and detection for those edges is the wave's vitest run only; specifier restored, tree clean. Independent scan of all `packages/elements/test/**/*.test.ts` relative imports confirms the two asset edges are the only non-`.ts` literal relative targets (`./${module}` is a dynamic template, not a literal edge). tasks.md T002/T020 now record the two wildcard edges as typecheck-invisible with the wave's vitest run as detection point, and gate-decisions.md §4 carries the dated round-10 correction note scoping the earlier TS2307 statements to `.ts` specifiers — the overstatement is now false and the artifacts introduce no new contradiction. |
