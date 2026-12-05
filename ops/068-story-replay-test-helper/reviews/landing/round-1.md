---
scope: landing
phase: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 7913a21c3ac49da8c07e4d90bf52d9529ae5ff97
head: 933cc99d21c9a7b4d0ec6036e50819dbf5361c49
tree: 694617b6568091820b7ec5586716631dfb41ff2a
tdd_check: pass
---

# Landing review, round 1 (PR #141, op 068)

The local replay result is valid for this integrated tooling scope. Landing remains blocked by reached stock Mutation findings on the initial published run. The two terminal shard results below are sufficient to block independently of the remaining job classifications. The reviewed implementation and all four op test files have the same blobs as the first published head. [Phase approval](../phase-1/round-2.md) · [Initial hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493)

## Blocking findings

| ID | Location | Finding and required change |
| --- | --- | --- |
| L1-01 | [Detached replay writer and verifier](../../../../gates/lib/story-test-overlay.ts#L201-L238) | The normal `211-238` shard exited 1 with 15 findings on 35 mutants, comprising 11 `Survived` and four `NoCoverage`, with zero timeouts and compile errors. The rows reach the file-kind refusal, independent digest guards, completion and verification boundaries. Add test-first ordinary witnesses for the exact reached variants or record separately proved equivalence when applicable. Retain the checked file identity, incomplete-write handling and effective-byte verification. [Writer shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493/job/145001771091) |
| L1-02 | [TypeScript parse and helper lookup](../../../../gates/lib/story-test-overlay.ts#L104-L120) | The normal `91-120` shard exited 1 with 12 `NoCoverage` findings on 31 mutants. Its 19 compile-error rows are separate diagnostics. The absent general-pool witnesses include parse refusal, declaration traversal and uniqueness. Cover these exact branches through the ordinary compiler/composer behavior and retain the configured integration checks. [Parser shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493/job/145001770991) |

Reconcile all terminal stock jobs before the corrective scope is accepted. Require the exact final required matrix, including full Mutation and Plants, and fresh clean SonarCloud on the reviewed final head. The initial head's Code lint, Test lint and Typecheck passed, and its SonarCloud check has zero annotations. Those earlier results are tied to the initial run. [Code lint](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493/job/145001482406) · [Test lint](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493/job/145001482063) · [Typecheck](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493/job/145001482331) · [Initial SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/runs/145002157038)

## Integrated scope and replay evidence

The op triage is approved, all six tasks are recorded complete and the phase verdict remains approved. I reviewed the integrated change against exact main `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97`. The ordinary merge `0bab87b0d6ef29eb1e10658463d52ee46a267378` names first published `900f274a2231d29d92d6bf2618ef61678a7baa2c` and main as parents and has clean merge tree `f00f2536f2129f1e374bb0dd60b617b218cf1d32`. The subsequent changes add the exact main replay pin and receipts. The diff adds a tooling-only historical input and leaves product, dependency and workflow files outside this op. [Approved triage](../../../../triage/068-story-replay-test-helper.md) · [Tasks](../../tasks.md) · [Replay pin](../phase-1/replay-upstream.sha)

The helper path is bound to the committed declaration, a tests-only producer in candidate history, the matched committed scope, an actual runnable producer case and its reached assertion source. The composer checks the Git blobs and unique top-level declarations, preserves headers and bytes outside the selected bodies, avoids the recorded assertion sites and verifies the effective blob. The detached writer verifies regular-file and single-link identity and checks the restored and effective bytes before worker evidence can be used. The base and matching fix alone use this overlay. The head retains independent full ordinary selection and the no-descriptor and scaffold routes keep their normal behavior. The historical cache keys include descriptor, producer and effective blob identities, parser version and implementation, and exact cached historical red assertions are verified before reuse. The round 1 literal Git attribution and single-link findings have their signed fix proofs and no regression in this integrated scope. [Runner and phase routing](../../../../gates/bin/story-evidence.ts) · [Composer and writer](../../../../gates/lib/story-test-overlay.ts) · [Cache identity](../../../../gates/lib/story-cache.ts) · [Fix proof](../phase-1/red-fix-1.log)

The fold reduced 13 commits to six and retained the mapped producer trees. I compared the archives before and after the fold and the current main-integrated report using the project, file, full case, assertion text, occurrence and applicable helper keys. All 17 original and two fix assertions match, including the final overlays. The post-fold producer lanes ran fresh. The main-integrated report reuses those exact signed producer receipts and re-executes both overlays and all four head files fresh at `a4db66f1af08878f97a786cd8754d314382c1e95`. The head exits 0 and the committed replay matches raw SHA-256 `6bbbd3a32fc7b061c3ca2dd802b2baa55cb18ceafc2ea0dacc5f99cb899b18b7`. [Fold map](../history-map.txt) · [Exact main-integrated canonical receipt](../phase-1/tdd-check.json)

## Scope of the consumer and compatibility evidence

The separately pinned #29 consumer probe used the same runner blobs, recorded both `settledScroll` and `assertKeyboardRows`, and reproduced all seven original assertions for effective blob `3d53b42f22351f334868481f5d5462620cc8b384`. Its complete committed head was green. The untouched original #29 revision independently passed all 43 cases in the full prose browser file. PR #141 supplies replay tooling and supports #29. PR #132 owns the prose change, its committed declaration and its own final replay and hosted acceptance. This PR carries no #29 closing action and does not attribute the original dark browser failure. [Consumer receipts](../phase-1/verification.md#native-phase-and-original-browser-evidence) · [PR #132](https://github.com/Ocelle-HQ/ocelle-components/pull/132)

The private #111 compatibility merge retained the ordinary and causal routes, with 391 focused unit cases and nine focused integration cases. I matched the raw integration receipts, including both native causal positives, private setup, the independent head failure and held-input refusal in both arms. That proof is bound to the private merge and leaves #111's hosted failures and release requirements open. [Compatibility receipts](../phase-1/verification.md#current-main-and-parallel-replay-compatibility)

The prior local stock pilot stopped on the external memory watchdog with exit 143 and produced no Mutation verdict or report. The phase-base Plants listing selected 326 and judged zero. This landing review reused the recorded evidence and ran no native gates. [Local pilot](../phase-1/verification.md#current-main-and-parallel-replay-compatibility) · [Plants listing](../phase-1/plants.md)
