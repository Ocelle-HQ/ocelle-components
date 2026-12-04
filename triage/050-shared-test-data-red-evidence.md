---
triage: 050
issues: [111]
decision: mission
target: "050-shared-test-data-red-evidence"
in_scope: [111]
out_of_scope: [11, 68, 96, 112]
semver: none
spec_prompt: "From #111 and triage/050-shared-test-data-red-evidence.md, make the Ocelle red-evidence lifecycle handle assertion failures caused by changed shared test fixtures or registry expectations. Design a reviewable causal proof or a recorded acceptance path with independent red/green replay evidence. Keep the tests-only red requirement, exact runnable inventory, unrelated failure guard, and setup and load error rejection. Verify test-first on a representative release-like mixed red commit, a coincident unrelated failure, a green control, and replay and history folding on the recorded SHAs. Keep #11 release delivery, #112 observer pins, and authorizing an exemption outside this mission."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:52:28Z
---

# Triage 050 — Red evidence for shared test data

## Issues read

- #111 is open, with no labels, milestone, parent or sub-issues. The issue reports that a tests-only red commit updating a registry fixture or shared expectation can trigger valid assertion failures at unchanged lines, preventing `red.sh` from recording the commit. The resulting absence of a red SHA blocks independent replay and leaves the history fold without its red checkpoint. The issue proposes causal attribution or a recorded operator-accepted path. No dedicated implementation PR was found. [#111](https://github.com/Ocelle-HQ/ocelle-components/issues/111)
- Release mission 030's red commit `1a24aa0b` changed runnable tests and test fixture data. The phase record identifies `unchanged assertion in gates/test/plants.test.ts:92`, about 120 unchanged-line failures attributed by the operator to fixture and registry-expectation changes, and 151 changed-line assertion failures. The operator recorded acceptance for that phase. Its checked-in `tdd-check.json` still reports an empty red-commit list, invalid base and scaffold replays, and a passing head. The older approval is evidence of the workflow gap. [PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121) · [Phase decision](https://github.com/Ocelle-HQ/ocelle-components/blob/claude/011-release-v1/specs/030-release-v1/reviews/phase-1/operator-red-decision.md) · [Phase receipt](https://github.com/Ocelle-HQ/ocelle-components/blob/claude/011-release-v1/specs/030-release-v1/reviews/phase-1/tdd-check.json)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #111 | Focused proof and history mechanics | In scope | Connect admissible shared-data assertion failures to the test-only red checkpoint and preserve that evidence through replay and folds. |
| PR #103, Op 034 | Landed proof rules | Existing contract | The structured classifier requires exact project/file identity, a unique failing case, a true assertion error, and an eligible location. An unrelated failure in a selected but unchanged runnable file invalidates the run. [PR #103](https://github.com/Ocelle-HQ/ocelle-components/pull/103) |
| PR #78, Op 025 | Landed focused replay | Existing contract | Red, base, scaffold, fix and head proofs are distinct. The assertion must remain meaningful at its original and replayed revisions. [PR #78](https://github.com/Ocelle-HQ/ocelle-components/pull/78) |
| #96 and PR #101 | Landed integrated-main replay | Prerequisite | Preserve the exact upstream pin and branch edits to shared tests. Acceptance of an older phase without proof under the present rules is a separate policy question. [PR #101](https://github.com/Ocelle-HQ/ocelle-components/pull/101) |
| #11 and PR #121 | Release mission | Regression input, out of scope | Provides the red commit and receipt. Its remaining release work and any history repair belong to its own branch. |
| #68 | TDD diagnostic bug | Out of scope | The report about exit 2 being counted as red is independently scoped. This change must preserve rejection of tool, setup and load errors. [#68](https://github.com/Ocelle-HQ/ocelle-components/issues/68) |
| #112 and PR #106 | Hosted Visual evidence | Out of scope | The observer workflow pin and historical Visual evidence attestation are separate from classifying local focused red assertions. [#112](https://github.com/Ocelle-HQ/ocelle-components/issues/112) · [PR #106](https://github.com/Ocelle-HQ/ocelle-components/pull/106) |
| PR #114 and `fold-history.sh` | Design-stage and phase history folds | Related, phase evidence only | The open PR folds approved design stages. Here the phase fold already preserves named red checkpoints and their parents. The affected path must produce evidence it can verify and retain. [PR #114](https://github.com/Ocelle-HQ/ocelle-components/pull/114) |

## Decision

**Mission, no package semver change.** A design decision is needed. The classifier currently rejects a failed case from an unchanged runnable file and also rejects a failing assertion outside the edited hunk inside a changed test file. Selecting more files through a shared-support change or `test-scope.txt` does not attribute their failures. A new causal proof and a recorded acceptance path have different effects on classification, independent replay and history records. The full spec and plan review is warranted because a permissive path could make pre-existing failures count as test-first evidence.

## Scope

- Derive a reproducible release-like fixture: changed shared test data causes a located assertion in an existing test to fail, alongside the normal changed-line proof. Cover the relevant unchanged-file and unchanged-line cases separately. Specify whether the accepted design covers data-only red changes or requires an accompanying changed runnable test.
- Preserve the exact test-only diff, inventory, assertion and revision protections. Show that merely selecting a test, naming a broad dependency, or reporting an assertion on a nearby line is insufficient. Exercise pre-existing and coincident failures, unexpected inventory, and non-assertion errors.
- Require the chosen path to carry a reproducible assertion identity through `red.sh`, final tests on base and head, and the existing archive and SHA remapping. Record what a reviewer can independently verify. A recorded acceptance still needs independently checkable red and green evidence for the named case.
- Use the existing release decision and red commit as a regression reference. Keep release branch changes, new exemption policy, hosted Visual reuse and general gate cleanup out of scope.

## Risks and open questions

The source location in a Vitest report records the failed assertion. It does not show which imported expectation or fixture value caused it. The design must distinguish a real contribution from an incidental dependency or another failing input. Replay and cache identity must bind any additional evidence to the exact candidate and declarations. Keep the tools failing closed when attribution cannot be established.

## What would change this decision

If another branch lands the same reproducible proof from red recording through phase folding, verify it and mark the issue already resolved. If the proposed repair requires exempting real behavior from independent red/green replay, return the policy decision to the operator before implementation.
