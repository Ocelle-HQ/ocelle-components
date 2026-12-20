---
phase: 4
round: 1
verdict: approved
base: c3811e1deccc173bdf0dad6b632db66267043aa7
head: ee89d4d6d55faf472e99ae56d296bb4eb467c3f6
tdd_check: fail
---

# Phase 4 review, round 1

Backfill review (operator decision, recorded in the mission contract): the story-loop records were written after the
implementation and phase 4 has no `base.sha`, so this round is scoped to phase 4's tasks T017–T019. The change under
review is `git show ed5364ab9` — the single phase-4 commit "feat(076): T017-T019 architecture gate, registry
coordination and phase-4 proof": 80 files, +18269/−244 (28 added, 52 modified, no renames or deletions), dominated
by the five inventory-consistent regenerated plant trees (~2500-line `inventory.json` copies each). The commits
between the base and this review's head that carry other phases' task ids (T021–T024, T028–T031 and the conflict
resolutions) belong to those phases' records, not to this round. The phase-4 structure was verified still intact at
the current HEAD ee89d4d6d (later phases built on it; the mutation-hardening and plant-root fixes below touched this
phase's surface after the phase head and are covered by the phase-5 receipts). The operator's backfill decision
accepts the tdd-check status as a process record; the phase's code and records are judged on their merits here.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R4-01 | note | reviews/phase-4/tdd-check.json | Status `fail`: no `base.sha` — the phase was not started by the story workflow, so no red/base/head lanes exist. On the merits: the gate's rules R1–R8 were proven red-first in phase 2 (T003/T004 synthetic-fixture suites `gates/test/architecture.test.ts` and `packages/elements/test/node/architecture-rules.test.ts`, red-first per their own headers); phase 4 completes the gate against that suite and proves every rule class with eleven plants (eight fail, one error, two pass controls). The phase's test-file changes align the synthetic fixtures with the generator's identity scheme (element targets by tag; shared resolved via `../../../shared/`) with the expected findings unchanged — no weakening. No dedicated red commit exists for this phase's diff; the operator's backfill decision accepts the status as a process record. | None. |
| R4-02 | note | reviews/phase-4/plants.md:5, :248-256 | The recorded plants run exits 2, not 0: `ENOTEMPTY: directory not empty, rmdir '<tmp>/ocelle-plant-mutation-*/.git/objects'` — the same environment blocker phases 1–3 documented (the mutation plant's temp-dir cleanup racing a writer), with every plant's note lines before the race showing expected behaviour and the affected set the full plant list. The record's own post-fix confirmation (2026-12-15) re-ran the full gate after the registry-pins fix: same single race line, zero `plants:`/`architecture:` finding lines. The race was fixed behaviourally in-branch (db8ac3eb6) after this phase's head; the fresh `--affected c3811e1de --list` comparison at this review's HEAD exits 0 with the same selection class (R4-02 evidence under Checks run); the record's note line names `gates/gates.json` as the selection source where the fresh run names `gates/bin/plants.ts` — the same class difference the phase-3 round recorded (R3-03). CI's plants job runs the same gate and is green: run 50534852085 on head `6c39143ed`, plants plan and all 77 plants shards success (receipts `reviews/phase-5/plants.md` and `reviews/phase-5/suite.md`, backfilled in 44142fe6a). | None. |
| R4-03 | note | tasks.md:63-65 vs commit 9d5a9290f | The T017–T019 ticks landed in the later commit 9d5a9290f ("US3 evidence records, lint debt and test-contract fixes"), not in the phase-4 implementation commit ed5364ab9, which carries the work and its plants.md proof. The task lines themselves are complete (no R3-01-style truncation: T017 is 930 chars ending at its prerequisites clause). Records only. | None. |
| R4-04 | note | packages/elements/scripts/inventory.ts:241-256 (ed5364ab9) | The generator's `declaredEdges` carry-over (`priorDeclaredEdges`, R-04 authoring mode: regeneration carries the previous inventory's authored declarations per tag) is new behaviour in ed5364ab9 with no dedicated red-first test. A kill path exists at the phase head: `packages/elements/test/node/inventory.test.ts:200-203` regenerates the committed inventory byte-identically at its recorded base, and the committed file carries authored edges (the ocelle-dialog registration edge from 67c5c377d), so a carry-over that drops or reshapes them fails the regeneration comparison. Noted for transparency under the same process record as R4-01. | None. |

No blocking findings.

## Test quality

- **TDD check**: status `fail` as recorded (R4-01). No `red-commits` or `scaffold.sha` exists for this phase; the
  rule proofs predate it (phase 2's red suite) and this phase adds the plants, not new rule behaviour.
- **No weakened, skipped or deleted tests**: the diff's test changes are count re-pins to the 19-gate world
  (`gates/test/plants.test.ts`, `plants-job.test.ts`, `registry.test.ts`, `ci-checks-contract.test.ts`: 56→59 and
  57→60 plants, 18→19 gates, contract counts 18→19 and 19→20 — equally strict exact-output assertions), the
  `architecture-rules.test.ts` fixture corrections named in R4-01 (expected findings unchanged), and the registry
  plants' own fixture pins updated to match (the op 023 pattern the commit message names). No test was skipped,
  deleted or loosened.
- **Every test asserts observable behaviour and can fail**: the gate suites assert exact exit codes and finding
  rules, messages and locations per rule class; each fail plant's `plant.json` expects exactly its own rule's
  findings (e.g. `fail-layer-direction` expects one `layer-direction` finding at the planted upward edge, declared
  so R3 is the only finding); `error-missing-inventory` asserts exit 2 with its cause; the pass controls assert exit
  0 with zero exemptions (`pass-repository`) and accepted shared/same-layer declarations (`pass-shared-usage`).
- **Acceptance scenarios**: SC-002 is pinned by `inventory.test.ts:205-216` (53 elements each recorded exactly
  once, layers, the ambiguous rationale for ocelle-scroller, derived shared consumers); SC-003 by the eleven plants
  plus `pnpm run gate:architecture` exiting 0 on the migrated repository with no exemptions.
- **Moved suites run and pass at this review's head**: `elements-node` 14 files / 1494 tests; `gates` 118 files /
  5228 tests (Checks run). The chromium element suites were not re-run here; the branch's CI receipt covers the
  full required suite on a later head containing this phase's tree.
- **Mutation**: `mutation_command` is set, but a full `gate:mutation -- --base c3811e1de` run was not re-executed
  for this round (the phase-2 and phase-3 rounds set the same precedent for a full run); the branch's mutation
  receipts cover this phase's code: the architecture scanner's mutation range landed at zero survivors (fc94b8ecf;
  `reviews/phase-5/mutation.md`), with equivalent-mutant records for the timeout-divergent (284e7fcf3) and regex
  (3f2a9e35f) mutants and the Stryker directive placement fixes (f0971feb7, 9d799c40b); CI run 50534852085: 190 of
  192 mutation shards green, the two affected groups at the documented 10-minute cap (#40/#55/#48, receipt
  5aa9f0690). Noted, not blocking.

## Checks run

Environment: Node v22.22.2 and pnpm 12.16.1 (system node); `git status --porcelain` clean before the review.

| Check | Result |
|---|---|
| `pnpm run gate:architecture` | exit 0; `architecture: 53 elements checked, no finding` — T019's zero-exemption proof holds at this head |
| `pnpm run gate:plants -- --affected c3811e1de --list` (the procedure's plants comparison; judges no plant) | exit 0; `note: affected: every plant, by gates/bin/plants.ts (shared gate source)`; `347 of 347 plants selected, none judged (--list)` — the same selection class as the record (R4-02) |
| Root typecheck: `pnpm exec tsc -p tsconfig.json --noEmit` | exit 0 |
| `pnpm exec vitest run --project elements-node` | exit 0; 14 files, 1494 tests passed (7.1 s) |
| `pnpm exec vitest run --project gates` | exit 0; 118 files, 5228 tests passed (14.8 s) — includes the registry, plants and ci-checks-contract suites that enforce `gates.json` ↔ `ci.yml` ↔ `ci-checks.md` ↔ the registry fr020 list as one set |
| Registry agreement (T018, spot-checked at HEAD) | `gates/gates.json` 19 entries with `architecture` (:149, check "Architecture", `plantForm` repo-tree); `gates/lib/registry.ts` fr020 (:46); `.github/workflows/ci.yml` `architecture` job (:369); `specs/001-repository-foundation/contracts/ci-checks.md` "Gate IDs: 19" / "Required check names: 20" (:14-15) with the Architecture row; `gates/README.md` row incl. what the gate does not prove |
| Signoff | ed5364ab9 carries the `Signed-off-by: MOES-Media` trailer |
| Tasks | T017–T019 ticked (ticks in 9d5a9290f, R4-03); the work is present: eleven plants under `gates/plants/architecture/` (eight fail, one error, two pass controls), each fail plant carrying an inventory-consistent regenerated tree and expecting exactly its own rule's findings; `gates/lib/plant-repo.ts` copies `packages/elements/architecture` in the configuration set and gained the `inventory: "absent"` delta key; `gates/lib/plant-runner.ts` selects the architecture plants from element paths; `package.json` gained `gate:architecture` |
| Full required suite | not re-run here; CI run 50534852085 on head `6c39143ed` (receipt `reviews/phase-5/suite.md`) covers the full suite on a head that contains this phase's tree |
| Post-head surface | the phase-4 surface was hardened after ed5364ab9 by the mutation records (fc94b8ecf, f79b5462e, 6e85f4266, 376cac65b, f0971feb7, 9d799c40b, 284e7fcf3, 3f2a9e35f), the plant-root self-consistency fix (6c39143ed) and the inventory refresh for the merged canvas import (a0c762c3d); the structure is intact at ee89d4d6d — the gate exits 0 (inventory fresh, R8 green) and the plants and registry rows are present |
| Constitution | Principle IX is what this phase proves (co-location, declared edges, the gate with plants); no element names, events or I/O change (gate-and-records phase); Principle VIII covered above; the gate itself documents its limits (runtime-only composition, dynamic tag creation, host-provided behaviour — issue #151) |

## Earlier findings

None. This is round 1.

Verdict: approved