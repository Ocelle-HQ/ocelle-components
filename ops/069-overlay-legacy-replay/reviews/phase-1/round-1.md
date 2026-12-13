---
phase: 1
round: 1
verdict: changes_requested
base: 644ba9ea7862d21700b192f2b531c1af77569d08
head: ee644186bb6ea6a5ee79a28bf381a068019ca12e
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `gates/bin/story-evidence.ts:984-999`, `1527-1528` | FR-003 requires current committed support. Only causal heads check the tracked tree. Legacy head setup can rewrite a failing declared observer or product input and earn a pass. | Verify committed tracked inputs after setup and worker for the independent legacy head. Reject drift and prevent reuse of unverified head results. Cover both substitutions with signed regression tests. |
| R1-02 | blocking | `gates/bin/story-evidence.ts:1524-1530` | FR-003 requires the built Dialog close control. Comparing six selections against the same candidate-supplied list permits a passing substitute for that failing control. | Bind the six registered project/file pairs to the intended witness and control identities independently of the submitted scope. Reject replacements even at equal cardinality. Preserve independent head reporting when historical proof fails. Add a signed regression. |

## Test quality

I reproduced each finding in disposable copies of the native fixture from `gates/test/integration/story-legacy-replay.test.ts` using its normal `check(f)` entry point and the configured runner. Each baseline failed with head exit 1. All three modified candidates passed with head exit 0 and six files selected.

- R1-01 observer. After `finish(f, {declare:false})`, replace the scenario event capture with `entry.push('wrong')`, commit and call `declareLegacy(f)`. The descriptor and committed scenario both identify blob `87bda3aa518b59f4842881d9e7470d51b801e6be`. Commit only a setup step in `fixture-setup.sh` replacing `wrong` with `opening` in `scenarios/dialog.ts`. Dialog and Drawer now observe `opening`.
- R1-01 product. After `finish(f, {failHead:true})`, append `sed -i 's/disabled at head/enabled/' packages/elements/src/fixture-close-control.ts` to setup and commit. The built Dialog observes enabled while the committed control remains disabled.
- R1-02 scope. Start again with `finish(f, {failHead:true})`. Create the sibling `browser/alternate.test.ts` with `collateralSource({...dialog, file:replacement})`. Commit this file and substitute it for `browser/dialog.test.ts` in `test-scope.txt`. Keep both witnesses and the original failing test and implementation unchanged. The original built Dialog records zero observations.

The phase and fix-1 red logs contain 13 and 3 assertion identities respectively. I matched every identity against the canonical red and fresh final-on-base receipts. The native, direct and order tests expose observable failures. I found no weakened signed assertions. The order regression already uses fix-1. Both findings need the next signed checkpoint.

## Checks run

- Reviewed the phase from the recorded base and isolated the operation against integrated main `8049ea1f4a58a059555a35b64620e20f61b4505e`. T001–T004 are present. T005 remains open through independent phase and landing review. The operation changes tooling and evidence without changing element or story behavior.
- Canonical TDD passed at the stated head. Both original reds were reused, both final overlays ran fresh and all seven focused head files passed fresh. There were no deferred files.
- Ran the affected Plants list on the phase base. It matched the recorded unmapped mutation workflow trigger and selected all 335 plants with exit 0. No plants were judged locally.
- Under the standing hosted-check decision, inspected [CI run 49064210654](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49064210654) records and verified merge `fef3026b5d02450db097333fd0d99a440c89abb7` has the stated main and head parents. The 14 Mutation shards reported 780 mutants, no survivors, four timeouts and no equivalent records. Typecheck, lint, content security, Accessibility and Sonar passed. I did not verify completion of Visual regression, aggregate Unit tests, aggregate Plants or the fresh isolated #61 consumer proof before returning these findings. Approval requires fresh evidence after correction.

## Earlier findings

First phase review round.
