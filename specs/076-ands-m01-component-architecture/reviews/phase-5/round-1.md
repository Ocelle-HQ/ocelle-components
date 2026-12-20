---
phase: 5
round: 1
verdict: approved
base: ed5364ab9058ff409b2058d1a21d156938e6864b
head: c08c132aa17dcf1f12cdaa7437f1a40044e98b34
tdd_check: fail
---

# Phase 5 review, round 1

Backfill review (operator decision, recorded in the mission contract): the story-loop records were written after the
implementation and phase 5 has no `base.sha`, so this round is scoped to phase 5's tasks T021–T027. The operator's
backfill decision accepts the tdd-check statuses as process records; the phase's code and records are judged on
their merits here.

**Base derivation** (the contract asked for it from history; the receipt's own base line confirms it): the phase-5
task ids appear in `efc8973a9` (T021) and `5d9864cdd` (T022–T024), both of which predate the phase-4 gate commit
`ed5364ab9` — a backfill ordering artifact: the comparison evidence was captured and recorded before the gate proof
was committed. The US3 implementation-and-proof block runs from `9d5a9290f` (the first US3 commit after
`ed5364ab9`) through `44142fe6a`/`c0ea99762`/`5aa9f0690`, and `phase-5/plants.md` itself names `ed5364ab9` as "the
phase-5 base, the US2 commit" — the phase-4 head. I chose `ed5364ab9058ff409b2058d1a21d156938e6864b` as the base:
the change under review is the phase-5-scoped commits of `ed5364ab9..HEAD` (the two pre-base evidence commits
judged through their receipts, which live under `reviews/` and are inside the range's tree), at head
`c08c132aa17dcf1f12cdaa7437f1a40044e98b34` (current HEAD). The range also carries other phases' records (the
phase 1–4 review rounds, the tdd-check backfill `130b163b1`, the phase 6–8 plants receipts of `44142fe6a`) and two
main merges (`d0ae6950a` #140, `ca1111949` #162); those belong to those phases and are out of this round's scope.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R5-01 | note | reviews/phase-5/tdd-check.json | Status `fail`: no `base.sha` — the phase was not started by the story workflow, so no red/base/head lanes exist. On the merits: phase 5 is comparison-and-proof work against T001's frozen baseline, not new behaviour; the behaviour changes inside the range (the test-contract fixes of `9d5a9290f`, the plants configuration set, the mutation records) are each covered by an existing red suite or a receipt with a kill path (mutation.md's equivalent records, the plant-repo unit pins). No dedicated red lane was possible for the evidence itself. Accepted as a process record per the operator's backfill decision. | None. |
| R5-02 | note | reviews/phase-5/suite.md | The local full-suite verdict is not clean on this machine: `plants: 74 problems in 347 plants` on candidate `07957fd82` (45 container-engine visual plants, 29 plant-harness gaps fixed in-branch by `a3eb7e762`…`56ee2f005`), and `gate:unit-tests` exit 1 with 59 of 16041 failures attributed (42 inherited-`GIT_PAGER` replay cases, 11 container-engine, 2 text-metric cases red on `origin/main` too, 3 plants-robustness root gaps fixed in `06ea72250`). The clean full verdict is carried by CI run 50534852085 on head `6c39143ed` (tasks T026/T027, `evidence-index.md`); the deferral is recorded, not failed, and no gate was lowered or exempted (FR-017). The run logs live outside the repository (`/tmp/t026-receipts*.log`) except the committed `receipts-rm10.log`. | None for this phase; the CI receipt is the authoritative proof and is named by the tasks. |
| R5-03 | note | reviews/phase-5/mutation.md (shard-receipt prose) | The prose calls `539c89fad` "the landing candidate", while tasks.md T026/T027 and `evidence-index.md` name `6c39143ed` (run 50534852085) as the landing candidate; the table's last row agrees with the tasks. A stale label in the receipt, record-only. | None. |
| R5-04 | note | reviews/phase-5/plants.md:3-4 | The receipt attributes the affected-selection note to `gates/lib/plant-repo.ts (shared gate source)`; the gate at this head emits the note from `gates/bin/plants.ts` (the shared-gate-source reason is defined at `gates/lib/plant-runner.ts:475`). The selection class is identical — this review's `--affected ed5364ab9 --list` re-run prints `every plant … 347 of 347 plants selected`, matching the record. Minor misattribution in the record. | None. |

No blocking findings.

## Test quality

- **TDD check**: status `fail` as recorded (R5-01). No `red-commits` or `scaffold.sha` exists for this phase.
- **No weakened, skipped or deleted tests** in the range: the test changes are (a) the entry-dialog/entry-drawer
  contract updates following `67c5c377d` — the assertion is stricter (the close control's `ocelle-icon` must now be
  registered; exact `toEqual` unchanged in shape); (b) the `readStories` discovery restoration in
  `storybook/test/integration/elements-stories.test.ts` (FR-016: a moved story must stay discovered; no assertion
  change); (c) plants configuration-set additions, each with new exact-output unit pins in
  `gates/test/plant-repo.test.ts` / `plants-robustness` / the integration suite (stricter); (d) the mutation-kill
  commits, which add tests (`flatten-dist.test.ts` +87, `architecture.test.ts` +129/+185, the cause-assertion
  name carry); (e) `dbdaaa3e7`/`0ed7f9956` move the specifier-shape failure message off `expect`'s argument list —
  the same assertion, made nameable; (f) `eb44f8357` drops a lockfile-only flag `pnpm why` no longer accepts
  (environment, not an assertion); (g) the Stryker disable records (`787e22894`, `376cac65b`, `f0971feb7`,
  `284e7fcf3`, `3f2a9e35f`, `abb62f66e`, `9d799c40b`) are the repository's sanctioned equivalent-mutant mechanism,
  each carrying its reason on the mutated line — not assertion weakening.
- **Acceptance scenarios**: SC-004 by `cem-regeneration.md` (byte-identical regeneration and vs the reconciled
  base, every module path resolving — `gate:manifest` re-run green at this review's head); SC-005 by
  `visual-axe-receipt.md` (904/904 visual captures match the committed baselines with no refresh; axe 0 serious or
  critical; the 28 pre-fix findings were a real FR-013 side-effect regression, caught and fixed in `67c5c377d`);
  SC-006 by `suite.md` plus CI run 50534852085 on the landing candidate; SC-007 by `mutation.md` (changed-line
  selection over the moved tree, the rename-delta plant for moved-file detection, equivalent records counted by the
  gate itself, the architecture scanner's range landed at zero survivors).
- **Moved suites run and pass at this review's head**: `elements-node` 14 files / 1494 tests; `gates` 118 files /
  5228 tests (Checks run). The chromium suites were not re-run here; the CI receipt covers the full required suite
  on a head containing this phase's tree.
- **Mutation**: `mutation_command` is set, but a full local run is not the proof form (10 102 mutants; CI's 183
  time-bounded shards are the authoritative sweep, as `mutation.md` records); the per-head shard receipts and the
  final head's 190-of-192 green (two groups at the documented #40/#55/#48 caps) are the recorded proof. Not
  re-executed here, as the phase 2–4 rounds set the same precedent.

## Checks run

Environment: Node v22.22.2 and pnpm 12.16.1 (system node); `git status --porcelain` clean before and after the
review.

| Check | Result |
|---|---|
| `pnpm run gate:architecture` | exit 0; `architecture: 53 elements checked, no finding` |
| `pnpm run gate:plants -- --affected ed5364ab9 --list` (the procedure's plants comparison; judges no plant) | exit 0; `note: affected: every plant, by gates/bin/plants.ts (shared gate source)`; `347 of 347 plants selected, none judged (--list)` — the same selection the T027 receipt records (R5-04) |
| `pnpm run gate:manifest` | exit 0; `manifest: 53 elements checked, no finding` — T021's path-resolution proof holds at this head |
| Root typecheck: `pnpm exec tsc -p tsconfig.json --noEmit` | exit 0 |
| `pnpm exec vitest run --project elements-node` | exit 0; 1494 tests passed (7.6 s) |
| `pnpm exec vitest run --project gates` | exit 0; 5228 tests passed (17.3 s) — includes the plant-repo and plant-runner suites that pin the configuration set the phase's fixes grew |
| Tasks | T021–T027 all ticked; every receipt the tasks name exists and is read: `cem-regeneration.md` (T021), `packed-comparison.md` (T022), `forced-colours-comparison.md` (T023), `visual-axe-receipt.md` (T024), `phase-5/mutation.md` (T025), `phase-5/suite.md` + `receipts-rm10.log` (T026), `phase-5/plants.md` (T027); the evidence index ties them to run 50534852085 |
| Packed-surface evidence spot-read | T022's delta table accounts for every file difference (3 superseded pilot emits, 156 intended `*.styles.*`, 159 intended nested barrels); the exports map is byte-identical (56 keys); no test/story content is packed |
| Full required suite | not re-run here; CI run 50534852085 on head `6c39143ed` carries the clean verdict (R5-02) |
| Constitution | the phase changes no element names, events, styles or I/O (evidence-and-records phase); Principle VIII covered above; Principle IX's gate stays green at this head; FR-015's forced-colours preservation is the T023 receipt, accessibility preservation the T024 axe receipt |

## Earlier findings

None. This is round 1.

Verdict: approved