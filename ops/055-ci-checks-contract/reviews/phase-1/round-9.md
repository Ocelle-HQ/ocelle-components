---
phase: 1
round: 9
reviewer: reviewer-renata
verdict: approved
base: d3e130edeb91e6e82e6d746600af36e35a05940d
head: d80d4edb4b6a6867c0c8bcd8c6bef725a4048a93
tree: 330131fd8e752f0a7fda63e36b6e70c3b8af4014
replay_upstream: 4b43c8458872da0466ebadd47484501dcd4c0091
tdd_check: pass
---

# Phase 1 review, round 9

**Approved for the exact reviewed candidate.** The current evidence completes T011 and T014–T020. T001–T010 and T012–T013 already have signed implementation and review evidence. The two round 8 witnesses remain in the canonical suite and their targeted source behavior is unchanged. The follow-up commits retain the registry, workflow and shared fixture interfaces. [Earlier phase review](round-8.md) · [Round 8 controls](round-8-fixes.md)

| Tasks | Verified evidence |
| --- | --- |
| T011, T014 | The fresh canonical replay produced all 61 prior assertion identities in their seven signed checkpoints and seven final-test overlays. All 15 lanes ran fresh. The same seven files passed on the candidate in 47.210 seconds. Hosted CI run 47365464335 passed all 19 required checks, including Plants, Unit tests, Typecheck, Code lint, Test lint and typed Mutation testing. [Replay](tdd-check.json) · [Hosted CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47365464335) |
| T015, T016 | Signed tests-only commit `e6216a0b1` precedes signed source-only commit `ff2e68059`. The latter allocates the same 62-member set once per scan. The fresh ordinary stock report shows that all 62 individual tag replacements were covered and killed, each with its named roster witness in the coverage set. Existing tag-specific controls were the first recorded kills for `div` and `section`. The whole-array replacement was killed and had 314 covering tests. [Signed witnesses](https://github.com/Ocelle-HQ/ocelle-components/commit/e6216a0b19fd30c0ece12e7e7d423794c9b47cc2) · [Signed source change](https://github.com/Ocelle-HQ/ocelle-components/commit/ff2e68059e585d0cdfc42a7ea475c4e5c5530dcf) |
| T018, T019 | Signed tests-only commit `e9262523b` adds grammar controls before signed source-only commit `b35df8d62`. The four patterns and flags are unchanged and reused per normal parse. The stock report attributes per-test coverage and a kill to every one of the 31 regex replacements across the four expressions, in groups of 4, 2, 6 and 19. The moved end-of-file plan slice covers lines 301–327, up from 301–319, while the timed introductory selector is unchanged. [Signed grammar controls](https://github.com/Ocelle-HQ/ocelle-components/commit/e9262523b2eadc4daea51170b7f5ebb1f8de7dfb) · [Signed source change](https://github.com/Ocelle-HQ/ocelle-components/commit/b35df8d622f30274b1cab997344f99480a09a7e1) |
| T017, T020 | The later matched stock pair tests the residual static issue and retains the prior tag proof. The pair used the same lock, declared selector and historical base, with only the planned parser source changed. The candidate completed in 427.94 seconds, and the control reached the prescribed cap in 590.40 seconds. No cgroup memory-event deltas were observed. On an identical 12-input parser corpus, six alternating samples per arm produced the same ordered findings. Median elapsed time per 4,800 calls was 1,258.22 ms for the control and 1,200.64 ms for the candidate, with overlapping sample ranges. [Round 9 scope](round-9-fix-plan.md) · [Round 10 scope](round-10-fix-plan.md) |

The laboratory revisions were tests-only `e9262523b2eadc4daea51170b7f5ebb1f8de7dfb` and combined `b35df8d622f30274b1cab997344f99480a09a7e1`, with base `07ddfa976947ded6a72cf9b2aeb0df9aa4504353`. Both ran the normal Mutation gate with `gates/bin/plants.ts:664-683,gates/lib/ci-checks-contract.ts:1-30`. The combined report records effective ranges 664–670 and 682–683 in Plants and 1–30 in the contract parser, eight workers, and per-test coverage. Its report SHA-256 is `4c826a6eea3470c9b178a33ce6565813700fa02c5f0f551108c4f1b679b2dbea`. It contains 96 killed, three compile errors and one ignored equivalent entry, with zero survivors and zero mutant timeouts. The candidate exited 0. The control exited 124 without a terminal report. Per-stage timings were unavailable. The pair establishes completion within the existing stock budget with the residual expressions moved into the parse path. The control’s terminal runtime, mutation outcomes and relative speedup remain unmeasured.

The replay receipt SHA-256 is `62c9a60926c3c6e78dcd700710ef766c6693c6ff9e62b05a63fcc985bfeab405`. I matched checkpoint SHAs and red identities by project, file, test, assertion text and occurrence. The phase and fix groups retain 41, 9, 2, 3, 1, 3 and 2 assertions. The independent historical merge-tree check confirms that the only custom conflict resolutions are the exact integrated CSP row in six fix predecessors and the generated catalog in two of those predecessors. Gate code and tests retain Git’s normal merge results. [Signed ledger](red-commits) · [Reviewed current CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47365464335)
