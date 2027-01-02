---
phase: 2
round: 1
reviewer: reviewer-renata
contract_check: pass
mutation_check: fail
checks_check: pass
plants_check: fail
architecture_check: stale
verdict: changes_requested
base: 7776840c061b523ab04eca491e090513186987f1
head: 8b7ae297033b67d5e8122c693ed599b9b7a7e218
tdd_check: pass
tdd_lineage_digest: e942ca5fd92a678fd7338e8089388cfc33e2bf6779c42b59871f0e772a7386ad
tdd_ci_digest: 31c7f6d97287e8d4289d9e25aa8ab59adbf31c02085ca81af7cfbdebe9fec132
---

# Phase 2 review, round 1

Mode: phase (speckit-story-review). Independent review of `7776840c0..8b7ae2970` (111 files;
mission commits for the W2 build mechanism plus the merge of main via fd5d1719f and the evidence
chain). Verdict: **changes_requested** — three blocking evidence findings (R2-1-01..R2-1-03).
The phase-2 code itself (staging transform, scrub fixes, fixture syncs) shows no contract or
test-quality defect; the blockers are required evidence that is red or stale at the candidate.

## Findings

| R-ID | Severity | Class | Claim | Evidence | Remedy |
| --- | --- | --- | --- | --- | --- |
| R2-1-01 | blocking | mutation | CI Mutation testing is red at the exact evidence candidate: 9 surviving mutants on the changed lines of the new scrub code (`gates/bin/story-evidence.ts:244` capture `process.env.OCELLE_STORY_FULL_CI === "1"` — StringLiteral, EqualityOperator, ConditionalExpression×2; `:301` diagnostic condition — ConditionalExpression/LogicalOperator×5) plus 1 compile-error mutant and 1 zero-mutant entry; run summary "14 findings in 3 changed files (16 mutants on changed lines; 0 timeouts, 1 compile error, 1 zero-mutant entry)". No equivalent-mutant record exists for them (mutation-fix.md covers only flatten-for-build.ts and predates the scrub commits). The regression was introduced by the scrub pair: mutation green at a9310fd46 (run 53295325523), red at 7f74dd40a (run 53299770210) and at 67a0c6080 (run 53310763365). Distinguishing tests are possible (set the runner env, invoke `replayStoryWorker` with an invalid-evidence input, assert the env is scrubbed and the diagnostic is emitted). | `gh run view 53310763365 --log-failed` (Survived lines at story-evidence.ts:244/:301); `git show 7f74dd40a`, `git show 67a0c6080`; mutation-fix.md | Add focused tests that kill the changed-line mutants (or record equivalence with a semantic reason), then a green mutation sweep at the final candidate. |
| R2-1-02 | blocking | architecture | `architectureReview: "required"` (execution-contract.json) and the committed Andy receipt is stale at the candidate: `bash tooling/speckit/bin/architecture-check.sh phase-status 2` exits 2 with "stale architecture candidate" (architecture-1.json head `19cf253ac` ≠ HEAD `8b7ae2970`). Only a fresh clean Andy receipt can permit approval; no digest can be bound this round. | architecture-check.sh exit 2 (this review); reviews/phase-2/architecture-1.json (round 1, head 19cf253ac, findings ARCH-001/ARCH-002 — both notes, both dispositioned in-repo: CAP-076-01 in operator-decisions.md, ARCH-002 via the p2a-receipt.md rename 4f8bf8ac9) | Andy re-issues the phase-2 receipt at the final candidate; carry his findings into the next round and bind the returned digest as architecture_digest. |
| R2-1-03 | blocking | plants/tasks | The phase-gate record is incomplete and stale: task T014 is the only unticked phase-2 task, and plants.md records the plants aggregate at candidate `6601e7013` — not the review head — while plants-relevant inputs changed after it (514ef4f31 amended `gates/bin/config-copies.ts:12` and the gates/plants/config-copies fixtures). No exact-candidate plants aggregate is recorded; local `gate:plants` re-runs are forbidden by the review contract, and the CI route requires the exact candidate. | tasks.md Phase 2 (`- [ ] T014`); reviews/phase-2/plants.md (candidate 6601e7013, run 53044698119, exit 0); `git show 514ef4f31 --name-only` (post-receipt plants input change) | Record an exact-candidate plants aggregate (CI source with candidate/run/exit fields) at the final candidate and tick T014, or the operator dispositions the gap. |

Notes (non-blocking):

- N2-1-01: `base..HEAD` includes 9 merge-derived commits from main (fd5d1719f "Merge base branch
  tip (73ef2975b) to restore PR mergeability"); the merge introduced 0 files outside
  `tooling/`, `specs/`, `.specify/` — recorded reason present, outside mission scope.
- N2-1-02: the GitHub artifacts API returns `checksum: null` for story-tdd-2-attempt-1
  (id 18475012328); the receipt binds artifact_id and artifact_digest
  `3b1e59f7f3f08ac1aa68bb045133ebe7189639960b3e0cce01e0838ca35bd960`. Run, workflow, job,
  candidate and attempt were independently verified via gh; the artifact bytes were not re-hashed
  locally (limit).
- N2-1-03: no CI run exists at head 8b7ae2970 (the two post-candidate commits 5a5656717/8b7ae2970
  are evidence-only); review-only commits may reuse the receipt, and the last code-candidate CI
  (67a0c6080) is the mutation-red run of R2-1-01.
- N2-1-04: one red-lane assertion (fixupMapSources "no staged module") is line-wrapped at head
  versus the single-line form recorded in the red evidence; the obligation is semantically
  identical (verified side by side) — not a weakening.

## Checks run

- HEAD verified `8b7ae297033b67d5e8122c693ed599b9b7a7e218`; base.sha `7776840c0…`; scaffold.sha
  `0299b8166…` (scaffold adds stub signatures + tsconfig.build.json only — no behaviour, no test
  files); worktree clean.
- Digests: `sha256sum post-red-lineage.json` = `e942ca5f…786ad`, equal to tdd-check.json
  `post_red_lineage.digest` and the bound `tdd_lineage_digest`; `sha256sum tdd-check.json` =
  `7fe7a5c2…`; its `ci` block is field-identical to tdd-ci-receipt.json, whose `report_digest`
  `31c7f6d9…` is the bound `tdd_ci_digest`.
- tdd-check.json: status `pass`, head `67a0c6080…`, base as given; red lane a9bae7534 exit 1 with
  13 assertions (all missing-behaviour failures); focused base exit 3 (missing-module), scaffold
  exit 1 (red), head exit 0; `problems: []`.
- Descriptor: 13 mappings, 27 additional, 19 testFiles (progression 9 → 17 → 19 verified at
  68d3e172a / 7937e0e6c / a9310fd46). tdd-lineage-review.json: tester-timmy, approved, head
  67a0c6080, lineage_digest e942ca5f…, coverage 59 ids identical to tdd-check reviewIds (diff
  clean), findings [].
- All 13 red assertion texts present at head (12 verbatim; 1 verified reformat, N2-1-04).
- gh (read-only): Story TDD run 53310763451 success, headSha 67a0c6080, job "Story TDD evidence"
  success, attempt/artifact as receipted — https://github.com/Ocelle-HQ/ocelle-components/actions/runs/53310763451;
  earlier runs verified as disclosed: 53291982031 failure @714c712a7, 53295325563 cancelled
  @a9310fd46, 53299770110 failure @7f74dd40a; CI run 53310763365 @67a0c6080 green on every job
  (typecheck, lints, unit shards, visual, a11y, plants plan, story-config copies) except Mutation
  testing (failure); CI @a9310fd46 fully green including mutation.
- Scrub scrutiny: 7f74dd40a touches only `.github/workflows/story-tdd-evidence.yml` (−2 diagnostic
  env lines) and `gates/bin/story-evidence.ts` (capture-then-scrub; the diagnostic condition reads
  the captured flag — semantics preserved); 67a0c6080 touches only story-evidence.ts (+2 deletes).
  No test fixture, story script or assertion was touched by either. `execute()` hardcodes
  `OCELLE_STORY_FULL_CI=1` + `SPECIFY_FEATURE_DIRECTORY`/`SPECIFY_FEATURE_NO_PERSIST`
  (tooling/speckit/bin/story-ci-evidence.mjs:101, introduced by 717e4bfab per `git log -S`);
  tdd-check.sh:20 reads the flag at CLI level, unaffected by the worker scrub.
- Fixture byte-match: 714c712a7's plantsRoot test_pathspec equals
  `gates/bin/config-copies.ts:12` verbatim; negative-control fixtures (pathspec/quotes/missing)
  keep divergent values — controls intact.
- Not run per contract (OOM risk): local `gate:plants`, `gate:mutation`, full suites; CI evidence
  inspected instead.

## Contract fidelity

The W2 mechanism maps to T010–T013 (all ticked, work present): `packages/elements/scripts/flatten-for-build.ts`
(staging transform, R-03/R-13 exact reconstruction from `@ocelle-styles-record`, transform errors
loud), `packages/elements/tsconfig.build.json`, and the T012 browser moduleBuild switch to the
staging tree (global-setup.ts). P-2a probe receipt (p2a-receipt.md) green: staged dist byte-identical
to the T003 baseline on the unmigrated tree. The FR-028 test_pathspec .mjs exclusion (operator-approved
95ba93803) propagated consistently to the gate constant, its gate tests and the plants fixtures
(514ef4f31, a2f74006d, 714c712a7). The two scrub fixes address runner-env leaks only (Disclosures 5–6);
they weaken no assertion and touch no fixture. No contract or implementation defect found.

## Test quality

Red-first: a9bae7534 is tests-only, 13 assertions, each failing for missing behaviour (empty staging
against expected sets), recorded with source text and diagnostics. The ENOENT scaffold hardening
(22c75435f, a2f74006d) preserves every obligation — the twice-identifier test still asserts staged
bytes equal TWICE_BASELINE and the restage test still asserts the staged file set — it only converts
scaffold-lane non-assertion errors into assertion failures. No skip/only, no assertion-free tests, no
mock-only assertions in the phase diff. Head lane green at the candidate (tdd-check head_exit 0).

## Gate and evidence integrity

The hosted focused-TDD evidence is internally consistent and independently verified at the candidate
(run/job/candidate/attempt/digests above; environment manifest in the receipt). The historical red
ledger is preserved (tdd-run1-diagnostic.json, status fail @9406c3b6a, committed evidence-only with
local-scaffold-repro.log at 5a5656717). The integrity failures are R2-1-01 (mutation red at the
candidate, unrecorded), R2-1-02 (stale architecture receipt) and R2-1-03 (stale plants candidate +
unticked T014).

## Disclosures

1. FR-028 amendment 514ef4f31 collateral: descriptor testFiles 9 → 17 → 19 (verified at
   68d3e172a/7937e0e6c/a9310fd46).
2. Two ENOENT scaffold fixes (22c75435f, with a2f74006d): scaffold-lane classification only;
   obligations preserved (verified above).
3. Descriptor re-derivations at 7937e0e6c (17 testFiles) and a9310fd46 (19 testFiles, 59 reviewIds);
   the 59 ids match Timmy's coverage exactly.
4. plants.test.ts regression from 514ef4f31 (stale pathspec in the plantsRoot fixture the test copies)
   fixed by 714c712a7 (test-pathspec sync only; byte-match to gates/bin/config-copies.ts:12 verified).
5. Story-phase head-lane root cause: `OCELLE_STORY_FULL_CI=1` (execute() hardcode since 717e4bfab)
   leaked into vitest workers → checkReplayPhase forced-lineage branch → git ls-tree → strict doubles
   reject → 40/182 tests fail; fixed by 7f74dd40a (capture-then-scrub); the redundant workflow
   diagnostic env added at b6c1ca7e8 was removed in the same fix. Verified in source and git history.
6. Second leak: `SPECIFY_FEATURE_DIRECTORY`/`SPECIFY_FEATURE_NO_PERSIST` from execute() redirected the
   redaction suite's temp-repo story scripts → ENOENT; fixed by 67a0c6080 (scrubs all three vars).
   Verified in source.
7. Evidence run 53310763451 green at 67a0c6080; earlier runs 53291982031 (stale descriptor),
   53295325563 (cancelled), 53299770110 (redaction leak) — all three outcomes verified via gh;
   historical red ledger preserved.
8. Run-1 diagnostic (tdd-run1-diagnostic.json, fail @9406c3b6a) + local scaffold reproduction
   (40 failed / 0 bare errors, local-scaffold-repro.log) committed as evidence-only provenance at
   5a5656717 (4 evidence files, no code).

## Earlier rounds

None — this is phase-2 round 1; no prior phase-2 round or fix note exists. Andy's ARCH-001/ARCH-002
(note-severity) are carried above with their in-repo dispositions.

## Limits

No local heavy runs (contract); mutation findings counted from the CI log (9 survivors verified
line-by-line; the run summary reports 14 findings — 3 additional finding lines were not individually
attributed in the log grep). Artifact digest bound from the receipt (API checksum null, N2-1-02).

File written: `specs/076-component-colocation-atomic-design/reviews/phase-2/round-1.md`.
No commit (per assignment).