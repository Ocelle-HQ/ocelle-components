---
scope: landing
phase: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 803de702c68f5e4383716117a34029ed8a254957
head: 65f684cfbe50bdff2740a03c1c32809096289e9c
tree: 7927125f73b1fee6e15d73080b5aec5b5245f5ad
tdd_check: pass
---

# Landing review of PR #136

I approve the integrated diff for #111. The runner can credit an unchanged assertion only after its exact case passes in a control that restores the declared data. The ordinary direct route remains available. This review covers the candidate above. Later pushes need their own hosted checks.

## Findings

| ID | Severity | Where | Finding | Suggested change |
|---|---|---|---|---|
| L1-01 | Note | [Git command](../../../../gates/bin/story-evidence.ts#L171) | The runner now calls `/usr/bin/git` even for ordinary checkpoints. The prerequisite is in the phase evidence. | Mention the path in the contributor instructions for focused replay. |
| L1-02 | Note | [Case comparison](../../../../gates/lib/test-evidence.ts#L376) | Vitest truncates some parameterized titles. I observed duplicate names at the same line in the [registry](../../../../gates/test/registry.test.ts#L54), [plants](../../../../gates/test/plants.test.ts#L807) and [contract](../../../../gates/test/ci-checks-contract.test.ts#L177) suites. The ambiguity guard correctly rejects these inventories even with identical passing observations. | Document the need for unique titles, including passing siblings. A row index such as `%#` can distinguish cases before recording a checkpoint. Preserve the guard. |

## Boundaries and design

- The committed red scope names only the two audited registry paths. Changed existing regular blobs, tracked consumers, exact discovery, and the tests-only diff constrain attribution. The ordinary classifier still checks changed hunks. A declaration gives no credit by itself.
- The [runner](../../../../gates/bin/story-evidence.ts#L673) compares independent setups and discovers both selections before observation. It holds one checkout stable across workers, checks tracked bytes, modes, deletions and generated inputs, and swaps the approved blobs in place. The fixture write refuses aliases and extra hard links. Causal proof bypasses ordinary cache reuse. Shared causal inputs and historical helper overrides cannot share a label.
- A clean result maps to 0, assertion failures to 1 and invalid execution to 2 in the structured result. Only a tests-only red result can update the ledger. The existing pre-scaffold missing-module exception remains limited to ordinary replay. The wrapper can successfully deliver a rejection as JSON, so the verdict and ledger matter independently of process success.
- The [replay](../../../../gates/bin/story-evidence.ts#L1574) reconstructs the historical scope and comparator, checks overlay identities and keeps the original data and consumers on the final head. The native fold and version-change scenarios distinguish a replacement on the shared head from independent proof on a later branch.
- The feature extends existing internal selection and evidence checks. It adds no package surface, runtime network access, visual or keyboard paths, gate names, workflow changes or release actions.

## Test quality and history

I matched all 79 original located assertions to their fresh historical runs and final overlays by project, file, case, source text, occurrence and helper identity. All seven signed red commits change tests only. Phase 1 reproduced 34, 4, 3, 1 and 2 assertions and passed 11 final files. Phase 2 reproduced 31 and 4 assertions and passed five final files. Both replay receipts name the reviewed head and main pin. No lane resumed and no inventory was deferred. The native failure diagnostic rethrows the original assertion. I found no weakened test or new exemption.

All eight [mapped trees](../history-map.txt) and author records match. The remapped red commits retain their parent trees. I checked the three [resolution records](../phase-1/replay-resolutions.json), producer parents, 12 replacement blob IDs and SHA-256 digests, including final test bytes. The only gate change since the [phase 2 review](../phase-2/round-1.md) removes the obsolete mutation exclusion. This resolves R1-01.

## Checks run

- Locally, 522 tests in nine gate suites and 62 tests in two native integration suites passed. Typecheck, Code lint, Test lint, Style lint, Prefix, Pins, Manifest, Content security, config copies and sign-off on 107 commits passed. Both affected lists selected 335 of 335 plants and matched their triggers. All 423 tests in the four registry consumers passed separately. Comparing each suite with itself confirmed L1-02 and accepted the uniquely named Plants job suite.
- I verified all 130 successful jobs in [CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49040031941) and [SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/runs/150844347339). Merge `7789367ac0a39c384e89f44c3aea6850aba46d5f` has the exact base and head above and the same tree as the head. [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49040031941/job/150851561197), Visual regression and Accessibility passed.
- I checked all eight archive digests and ran the repository verifier against the merge. The six [Unit shards](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49040031941/job/150873787127) and the [full run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49040031941/job/150843965994) each matched 440 files and 15,278 tests. Every focused project and file appeared exactly once in the plan and passed on its assigned shard.
- All 24 [Mutation shards](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49040031941/job/150846700674) checked out the tested merge. They reported 1,363 mutants, zero survivors, 478 compile errors and one zero-mutant range for imports and types. I reviewed the native setup boundary exclusion and its exercised process test. Direct controls for the four individual timeouts at lines 335, 441, 694 and 1577 failed 1, 22, 1 and 1 tests respectively. All 380 passed on the restored source.
