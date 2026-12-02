# Operator decision: phase 3 red evidence and a standing #111 acceptance (030)

Asked by the run, answered by the operator (multiple choice), 2026-11-30.

**Situation.** `red.sh 3 phase` rejects red commit `22597239` (`evidence.status: invalid`, first problem
`unchanged assertion in gates/test/plants.test.ts:92`). It is the same shared-data cause as phases 1 and 2, tracked
as #111. 255 selected tests fail, every one on an assertion:
- 127 fail on lines the red commit changed.
- 128 fail on unchanged lines through shared data: evidence-reuse-shadow 67, plants 44, registry 7, plants-job 4,
  integration/plants 3, ci-workflow 2, integration/evidence-reuse-observe 1.

All 128 pass once only green's shared data is applied (the FR-020 list, `requiredJobs`, `gates.json`, `ci.yml` and the
observer pin). The breakdown is in `replaced-tests.md`.

**Decision 1: accept phase 3's red evidence.** The 127 changed-line failures are the red proof. Phase 3 stays
unfolded, as phases 1 and 2 do.

**Decision 2: standing acceptance for phases 4 to 6.** When `red.sh` rejects a red commit only for this shared-data
cause, the rejection is accepted without a new question. The phase still lists its shared-data failures by file in its
`replaced-tests.md`, with the proof that applying only green's shared data makes them pass, and the phase stays
unfolded. Any other `red.sh` rejection still goes to the operator.
