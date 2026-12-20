---
phase: 8
round: 1
verdict: approved
base: 7d5c8e6c9559706a2048e2137101875b032e7554
head: a915a1f58cb223d9a6424813e6bfb6dfd18b7eb0
tdd_check: fail
---

# Phase 8 review, round 1

Backfill review (operator decision, recorded in the mission contract): the story-loop records were written after the
implementation and phase 8 has no `base.sha`, so this round is scoped to phase 8's tasks T035–T036. The operator's
backfill decision accepts the tdd-check statuses as process records, not code findings; the phase's code and records
are judged on their merits here.

**Base derivation** (the contract asked for it from history): the commits carrying phase-8 task ids and their
subjects are `0fc3fb9de` ("docs(076): record the quickstart validation against the phase receipts", 2026-12-15 —
the T035 validation record `reviews/phase-7/quickstart.md`), `44142fe6a` ("docs(076): backfill the phase plants
receipts and the evidence index", 2026-12-20 — the T036 receipt `reviews/phase-8/plants.md`, the T035/T036 task
ticks and `evidence-index.md`) and `130b163b1` ("chore(076): record the backfilled tdd-check outputs for all
phases", 2026-12-20 — this phase's `tdd-check.json`). `0fc3fb9de` is the earliest; I chose its parent
`7d5c8e6c9559706a2048e2137101875b032e7554` ("fix(076): type the cleanup resolver undefined for the void-type
rule") as the base so every phase-8 commit falls inside the range `7d5c8e6c9..a915a1f58`; the range also carries
the phase 4–6 review-fix commits and the phase 1–7 review records, which belong to those phases and are out of
this round's scope.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R8-01 | note | reviews/phase-8/tdd-check.json | Status `fail`: no `base.sha` — the phase was not started by the story workflow, so no red/base/head lanes exist. On the merits: phase 8 is end-to-end validation work; its three commits touch only `reviews/**` and `tasks.md` (`0fc3fb9de`: the quickstart record; `44142fe6a`: the receipts and task ticks; `130b163b1`: the tdd-check records), so no behaviour-bearing unit changed and no red lane was possible or required. Accepted as a process record per the operator's backfill decision, the same treatment phase 7's round gave its `fail` status (R7-01). | None. |
| R8-02 | note | reviews/phase-8/plants.md:5-7 | The receipt attributes the full-set affected selection to `gates/lib/plant-repo.ts`; this review's `--affected 7d5c8e6c9 --list` re-run prints `note: affected: every plant, by gates/lib/mutation/report.ts (shared gate source)` and `347 of 347 plants selected, none judged (--list)`, exit 0. The selection class the record claims — every plant — is identical, and the phase-5 precedent it cites is real; only the named shared-gate path differs from what the gate prints for this base. Same record-only class as R5-04, R6-02 and R7-02. | None. |
| R8-03 | note | reviews/phase-7/quickstart.md:14 vs gates/plants/architecture/fail-barrel/plant.json | The negative-check line credits the architecture fail plants with "R7 on a removed public type export", but the `fail-barrel` plant plants the *extra*-export direction ("A barrel exporting one member beyond the CEM class and the frozen declaration-surface baseline"). The removal direction is the same symmetric comparison — the differing set is the symmetric difference of expected and actual (`gates/bin/architecture.ts:517`) — pinned against one-sided mutants by the extra-direction rule test (`packages/elements/test/node/architecture-rules.test.ts:292`) and inside the architecture scanner's mutation range, which landed at zero survivors (`fc94b8ecf`, `reviews/phase-5/mutation.md`). No plant or test names the literal removal scenario. Record-only precision; the R3 (`fail-layer-direction`) and visual `differs` (`fail-one-pixel`) negative checks are planted exactly as the record describes. | None. |

No blocking findings.

## Test quality

- **TDD check**: status `fail` as recorded (R8-01). No `red-commits`, `red-*.log` or `scaffold.sha` exists for this
  phase, and none could: the phase's commits change no test, source or configuration file.
- **No test surface changed**: nothing attributable to phase 8 adds, weakens, skips, deletes or loosens a test, so
  Principle VIII's red-first obligation attaches to no unit here. The phase 4–6 review-fix commits inside the range
  were judged in their own rounds.
- **Acceptance scenarios**: phase 8 is the polish phase and carries no user story; its independent test is the
  quickstart validation, which exists (`reviews/phase-7/quickstart.md`, `0fc3fb9de`) and maps the design
  `quickstart.md` § 1–5 and the "Negative checks (must fail)" section (quickstart.md:5-53) section by section onto
  the mission receipts, with the two environment corrections (container-engine attribution; mutation base
  `587e2c3b9` per IR-005) stated rather than hidden.
- **Mutation**: `mutation_command` is set, but phase 8 changes no source, and the authoritative sweep is CI's (run
  50534852085, as `phase-5/mutation.md` records); not re-executed here, the same precedent phases 2–7 set.

## Checks run

Environment: Node v22.22.2 and pnpm 12.16.1 (system node); `git status --porcelain` clean before and after the
review.

| Check | Result |
|---|---|
| `pnpm run gate:plants -- --affected 7d5c8e6c9 --list` (the procedure's plants comparison; judges no plant) | exit 0; `note: affected: every plant, by gates/lib/mutation/report.ts (shared gate source)`; `347 of 347 plants selected, none judged (--list)` — the full-set selection the T036 receipt claims (R8-02) |
| `pnpm run gate:architecture` | exit 0; `architecture: 53 elements checked, no finding` — the gate the quickstart § 1 validates is green at this head |
| Tasks | T035 and T036 both ticked (tasks.md:124-125); every receipt the tasks name exists and is read: `reviews/phase-7/quickstart.md` (T035), `reviews/phase-8/plants.md` (T036), `evidence-index.md:52-53` indexing both and the tdd-check set (`:54`); `reviews/phase-8/tdd-check.json` (`130b163b1`) |
| Sign-offs | every phase-8 commit carries `Signed-off-by: MOES-Media` (verified on `0fc3fb9de`, `130b163b1`, `44142fe6a`) |
| CI receipt | run 50534852085 on head `6c39143ed` carries the full required suite and the plants verdict (phase-5 `suite.md`/`plants.md` precedent); every commit since it is records-only under `reviews/**` and `tasks.md` (`git diff --name-only 6c39143ed..HEAD`), so the full-set verdict covers this phase — the reasoning phase 6's and 7's rounds applied |
| Full suite / visual / axe | not re-run here; the phase changes no source, and CI run 50534852085 on the landing candidate carries the clean verdict (R5-02's environment attribution stands) |
| Constitution | the phase adds no element name, event, style or I/O: Principles I–VII do not apply beyond the records' accuracy. Principle VIII: covered above. Principle IX's own gate stays green at this head (re-run above) |

## Earlier findings

None. This is round 1.

Verdict: approved