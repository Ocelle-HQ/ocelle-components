---
triage: 058
issues: [68]
decision: op
target: "story-fallback-red-evidence"
in_scope: [68]
out_of_scope: [27, 30, 34, 48, 66, 111]
semver: none
spec_prompt: "From #68 and triage/058-story-fallback-red-evidence.md, make both copies of the optional shell story runner reject usage, setup and tool failures as red evidence. Test red recording and final base and scaffold replay before the fix, preserve the focused runner and review JSON contract, and document explicit Docker-only evidence for local affected Plants."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T02:32:18Z
---

# Triage 058 — Reject runner errors as fallback red evidence

## Issues read

- #68 is open, assigned to MOES-Media and claimed in this session. Its four reports are no-argument Sign-off and range selection after merging main, Docker-only affected Plants, a single plant-repo hook timeout, and a base-tree exit 2 being counted as red evidence. It has no label, milestone, parent or sub-issue. The timeline shows the assignment and the issue points to #57 and #13 for the reports. [Issue #68](https://github.com/Ocelle-HQ/ocelle-components/issues/68) · [Claim](https://github.com/Ocelle-HQ/ocelle-components/issues/68#issuecomment-7398974813)
- The assessment uses main at `96a1afba97592c857e0cbe2e22403d976ef1088c`. Read the related scope records, current tests and gate contracts. No implementation PR dedicated to #68 was identified.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #4 / PR #18 | Landed Sign-off | First clause already supported | `gates/bin/signoff.ts:73–105` requires an explicit range and prints the complete usage on error. `gates/test/signoff.test.ts:181–193` asserts exit 2 and the exact message for no flags. CI uses the PR's current base SHA and head SHA with a complete checkout. [PR #18](https://github.com/Ocelle-HQ/ocelle-components/pull/18) |
| #57 / PR #64 and #13 / PR #77 | Original operational reports | Evidence | Op 022's notes document Docker and the omitted Podman comparison. Mission 020's phase 2 report records a single `Hook timed out in 10000ms` at `plant-repo.test.ts:263` under full-suite load and reports a passing green rerun. [Op 022 notes](../ops/022-focus-trap-details-icon-name/reviews/phase-1/notes.md) · [Mission 020 notes](../specs/020-disclosure-code-block/reviews/phase-2/notes.md) |
| #41 / PR #45 | Local affected Plants | Existing mode | Uses conservative selection and separate affected output. Visual plant engine resolution supports the existing environment override. An affected run is scoped phase evidence. [Op 016](../ops/016-plants-affected/op.md) |
| PR #78 and PR #103 | Focused story verification | Fourth clause addressed in the configured runner | Current main configures `gates/bin/story-evidence.ts`. A setup or worker failure is invalid evidence (2). An assertion failure is red (1). A classified pre-scaffold missing module is a distinct status (3), which requires a genuine scaffold red (1) for the phase to pass. [Op 025](../ops/025-spec-kit-verification/op.md) · [Op 034](../ops/034-workflow-pilots/op.md) |
| #111 / mission 050 | Active shared-data replay | Out of scope, coordinate | Its approved triage expressly excludes #68. It attributes true assertion failures at unchanged lines to test-only fixture edits and preserves their replay and fold evidence. Its branch changes the focused runner and structured tests. Both copies of the optional shell runner still have the defect on main. [Issue #111](https://github.com/Ocelle-HQ/ocelle-components/issues/111) |
| #48 and #34 / mission 056 | Hosted Plants throughput and disk | Out of scope, coordinate | The approved mission owns full hosted shard outcomes, timing, cleanup and its named Visual, Axe and robustness integration tests. It excludes #68's plant-repo hook and local engine behavior. [Issue #48](https://github.com/Ocelle-HQ/ocelle-components/issues/48) · [Issue #34](https://github.com/Ocelle-HQ/ocelle-components/issues/34) |
| #66 | Local affected selection | Out of scope | This issue owns narrowing the changed-path mapping while retaining fail-safe fallback. The existing selector and its inventory are unaffected by a Docker-only invocation. [Issue #66](https://github.com/Ocelle-HQ/ocelle-components/issues/66) |
| #27 and #30 | Parallel manifest and run summaries | Out of scope | #27 is claimed in its own session for shipped manifest paths, generator, gate and plants. #30 owns parallel run-summary conflicts and is handled separately. [Issue #27](https://github.com/Ocelle-HQ/ocelle-components/issues/27) · [Issue #30](https://github.com/Ocelle-HQ/ocelle-components/issues/30) |

## Decision

**Op, semver none.** The remaining confirmed behavior defect is limited to the generic shell story runner and its mirrored copy. Its expected behavior is already established by the test-first constitution and the configured focused runner's distinction between a failed assertion and a tool failure. One phase can prove it without altering structured replay or its governance. Folding into #111 would combine independent behavior and entangle active replay review.

## Scope

1. **Sign-off.** Treat the first request as met by the existing explicit message. Leave CI's range policy and DCO checks in place. A temporary Git graph with one signed topic commit and one unsigned main squash commit reproduced the range distinction. No arguments returned 2 and printed the expected usage. Using the old branch point after merging main returned 1 with one finding in three commits. Using `origin/main..HEAD` returned 0 with two checked commits and no finding. Use the exact integrated main boundary for the post-merge comparison. No production fix is required to exclude main's commits when the range is correct.
2. **Docker-only Plants.** `gates/lib/plant-runner.ts:218–224` substitutes `OCELLE_VISUAL_ENGINE` for Visual plants without an explicit engine, and `gates/bin/plants.ts:551,631` uses it for capture and probing. A resolver probe with only Docker present returned missing Podman for `both`, two Docker captures for local `docker`, and rejected `docker` under CI. Add the phase recipe `OCELLE_VISUAL_ENGINE=docker pnpm run gate:plants -- --affected <base>` to the affected Plants guidance. Record the full command and state that there was no Podman comparison in the local `plants.md` receipt. The existing required hosted check keeps both engines. Affects neither selection nor shard policy.
3. **Plant-repo hook.** Current `gates/test/integration/plant-repo.test.ts:115–117` registers `afterEach(cleanUp)` with no hook-specific override. The local 60-second constant belongs to individual test bodies. The case at lines 263–269 builds two temporary roots and the shared hook synchronously removes them (`gates/test/integration/workspace.ts:47–49`). The integration project still supplies no hook timeout override. The historical failure passed on rerun. Triage did not reproduce a current hook failure under suite load, so the op carries no speculative timeout increase. Revisit the named hook if a pinned repeat isolates costly cleanup or shows a reproducible failure that can be tested independently of wall time.
4. **Fallback red evidence.** A scratch Git replay using each current shell script copy and no `focused_runner` produced a recorded red exit 1, final tests on base exit 2, head exit 0, wrapper exit 0, and JSON `status: pass` with an empty problems array. The installed and source `tdd-check.sh:45,61,68` accept any nonzero status for the three red lanes. `red.sh:25–31` can also record such a status as red. In `common.sh`, a failing setup command exits through the same status channel as tests, including setup exit 1. Extend the disposable Git fixture coverage used in `gates/test/integration/story-redaction.test.ts` for both copies, then require assertion-status 1 in red, final base and scaffold checks and make setup failures unambiguously invalid. Include a passing real-assertion control, failed setup with no red record, raw exit 2 on base and scaffold, and a passing head. Keep the shell wrapper's expected process status and failing JSON distinct. Publish the legacy runner's exit-status contract so a configured test command knows to distinguish assertion failures from usage and tool errors. Preserve the structured runner's evidenced missing-module exception and its separate review contract.

## Risks and open questions

- A bare shell status cannot establish that an arbitrary command's exit 1 came from an assertion. The optional runner depends on the command honoring its exit contract. The structured runner continues to validate assertion identity, setup, compilation and inventory. The fallback must not reinterpret a raw load or usage failure as a missing-module exception.
- Keep the two shell copies in agreement and retain redaction. Coordinate tests with #111 if both patch the same integration test file, while preserving #111's current implementation separation. Documentation of local Docker evidence must not imply a Podman run or complete hosted coverage.

## What would change this decision

Close the implementation scope if both fallback copies already reject these scratch replay cases on current main. If the cleanup timeout repeats with a deterministic cause, scope and test that fixture change separately from structured red evidence and the hosted shard work.
