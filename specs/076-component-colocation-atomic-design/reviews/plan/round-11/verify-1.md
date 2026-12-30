---
input_digest: be4c99e75a3e4741b5d161a363ab789f93aa41508d25510110f1d84be897055b
refute_digest: 762b8acba68c3bc09014b6015464038ed9a0bf9efa08ebc7ec203bea56e105e8
---

# Squad round 11: verify 1

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-11-001 | resolved | The round-11 fix (934946eb7) corrects gate-decisions.md:162-167: the corpus-wide denominator now reads "the full 261-test-file census" with the original probe's scope stated explicitly — the undefined 239-file subset (175 top-level + 63 browser + 1 browser-file, excluding 10 node + 8 harness + 4 build) and a round-11 re-verification of the two-target claim against the full 261 corpus. Independent re-probe at HEAD 934946eb7: `find packages/elements/test -name '*.test.ts'` = 261 (175 top + 63 browser + 1 browser-file + 10 node + 8 harness + 4 build), matching the census stated at research.md:292/669, plan.md:47, tasks.md:20; scanning static relative import/export/require specifiers across all 261 files yields exactly two non-`.ts` targets — test/link.test.ts:6 (`../../tokens/fonts/SchibstedGrotesk-wght.woff2?url`) and test/personal-rail.test.ts:7 (`./browser/fixtures/rail-items.css?raw`) — so the corrected note's corpus-wide "only two non-`.ts` relative import targets" claim is true (the `./${module}` template literals in node/manifest.test.ts are generated-code text, not static import targets). Substance intact: vite/client.d.ts:249/254 `*?raw`/`*?url` wildcards verified in the tree, typecheck-green probe and wave-vitest-detection wording unchanged. No new contradiction: 239 + 10 + 8 + 4 = 261 is consistent with the mission census, and no stale "all … 239" corpus-wide wording remains in the artifacts. |