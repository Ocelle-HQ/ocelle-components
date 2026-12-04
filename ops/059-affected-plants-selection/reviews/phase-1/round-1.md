---
phase: 1
round: 1
verdict: changes_requested
base: 110917f2e4ab12cfffe6e85923480518a1dd0548
head: 89e35aef18cad4d9399fb14cd40417190ef2c705
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R1-01 | blocking | `gates/lib/plant-runner.ts:424–439` · `spec.md:11` · `plan.md:26` | An applicable registered release reader can silently disappear from the narrow selection. A direct selector probe registered both release families, supplied usable Pack contents and Unit tests cases but no Release readiness cases, and changed `packages/elements/CHANGELOG.md`. The result contained only `pack-contents/pass-sample`. The approved rule requires full fallback when an applicable family cannot be resolved. Separate missing-case or registry diagnostics still apply. | Add a red case for incomplete release inventory and require full fallback attributed to the package path. Retain the narrow complete release inventory and currently unregistered release controls. |
| R1-02 | blocking | `gates/bin/plants.ts:637–652` · `plan.md:12` | The ancestor checks, open and read are separate operations. `O_NOFOLLOW` protects the final component and the handle stat confirms the opened file kind, while an intervening parent-path change can invalidate the earlier checkout containment proof. Static symbolic-link coverage exercises only the already-altered case. The plan requires the comparison input to come from the verified checkout. | Bind the read to the verified checkout and parent identity or take the conservative fallback when that binding cannot be established. Add a harmless process-boundary witness for a changed parent between verification and read, with no unverified content used for classification. |

## Test quality

The signed `a0ede4e6e6670ea0ff28005a7ac2fe4f6289a404` red changes only the two test files. I compared all eight assertion identities and source anchors across the signed red and final overlay on the base. Both record the intended failures. The tests cover the five interleaved #82 export additions, exact reader families, first selecting path, nested Git roots, staged and effective contents, malformed and unsupported comparisons, and fallback for existing static link and mode changes. The final test edits strengthen the CLI and release controls and update the ordinary shard partition for the additional Plant. [Red replay](check-red-phase.log) · [Final tests on base](check-final-tests-on-base.log)

The recorded check is `pass` on executable candidate `7b80a462301119c42e30f11838aa6eb057e23c2b`. This review head adds four replay evidence files. The five observed runnable files match `test-scope.txt` exactly, with no deferred tests. The fixture under `gates/plants/` has its own normal outer Plant receipt with the candidate passing and both the legacy broad selector and an omitted Vitest reader producing assertion failures. The earlier whole-suite attempt stopped under the recorded memory limit. Its interrupted result supplies no whole-suite verdict. [Canonical replay](tdd-check.json) · [Scope rationale](replay-scope.md) · [Placed Plant evidence](plants.md)

## Checks run

- Repeated the exact affected listing. It exited 0 and selected all 327 cases because `gates/bin/plants.ts` is shared gate source. It judged zero. The full `--plan` still returns shards 1–77. Existing focused tests exercise clean `--verdict`, forbidden `--affected` use in required CI, and structural errors with zero selection. The required all-Plant run remains a hosted check. [Plants evidence](plants.md)
- Reviewed the comparison and open boundaries, and independently exercised the missing registered reader using the pure selector. Normal supported inputs keep deterministic inventory order and first selecting paths. Registry, workflow and structural judgment remain on the ordinary caller path. [Selection implementation](../../../../gates/lib/plant-runner.ts#L424) · [CLI comparison](../../../../gates/bin/plants.ts#L627)
- Implementation receipts record passing Typecheck and changed-file Code lint and Test lint. The narrower local Mutation attempt stopped with exit 143 before a verdict. Full hosted Mutation and Plants remain required. [Implementation evidence](plants.md)

## Earlier findings

First review round.
