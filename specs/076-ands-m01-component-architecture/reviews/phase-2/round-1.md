---
phase: 2
round: 1
verdict: approved
base: bcb7bdc715c894ac4793fd6263579f2921f4ba2b
head: 8e74cf6e74fda7e878d486cd0eff38fd9c4f7af9
tdd_check: fail
---

# Phase 2 review, round 1

Change under review: `git diff bcb7bdc71..dc29ea471` (commits fa534f198 T003, 4944cb511 T004, 7e699b694 T005,
ce3f550fc T006, 1fb03ae8a T007, 5e5cdc6a7 T008, c37808235 T009, dc29ea471 T020) plus 87905e80d (the phase tick and
the plants record). Phase 2 is gate-side and tooling only; no element module moves and the required suite stays
green, as the phase purpose states.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | note | specs/076-ands-m01-component-architecture/reviews/phase-2/tdd-check.json | Status `fail`: no red commit recorded (no `red.sh` run, no `tdd-exempt.md`), and the base and head lanes exit 2 (the base lane has no independently proven red assertions to replay; the head lane hits the unrelated US3 `list-detail.test.ts` failure that exists at this head's recorded point). The operator's backfill decision (in force for this review) accepts tdd-check statuses as process records, not code findings: the red-first tests of T003, T004 and T020 are embedded in their feat commits (each test file's header names the red reason and its kill path, and the T003 suite throws the documented could-not-run shape naming the not-yet-landed gate), so no red-only commit exists to record. Recorded here per the contract; the code and records are judged on their merits below. | None. |
| R2-02 | note | specs/076-ands-m01-component-architecture/reviews/phase-2/plants.md:5, :252-255 | The recorded plants run exits 2 with `ENOTEMPTY: directory not empty, rmdir .../.git/objects` during the mutation plant's temp-dir cleanup — the same environment blocker phase 1's review documented (R1 note on the plants cleanup race), reproduced across runs on btrfs and tmpfs. Every plant note line before the race shows expected behaviour, and the affected set mapped through the new shared gate source as the record states. The race was later fixed behaviourally (db8ac3eb6 "retry the plants cleanup when a gate child still writes"), after this phase's head. | None for this phase; the fix is already on the branch. |
| R2-03 | note | gates/test/integration/test-workflow-evidence.test.ts:492 | `runs real clean-worktree red, base and green checks and refuses malformed cache reuse` fails at this head (`focused.base.resumed`/`focused.head.resumed` are `false`, expected `true`), but it fails identically at the phase base bcb7bdc71 in the same environment, so it is pre-existing and not introduced by phase 2. The remaining 101 tests of the two touched gate suites pass. | None for this phase; tracked by the branch's own CI receipts. |

No blocking findings.

## Test quality

- **TDD check**: status `fail` as recorded (R2-01). The three behaviour-adding tasks (T003 gate rules, T004
  inventory, T020 flatten-dist) each landed red-first tests inside their feat commit, and each test file names the
  mutation it kills in a comment beside the assertion. No `scaffold.sha` exists for this phase, so the scaffold
  check does not apply.
- **No weakened tests**: nothing in the diff deletes, skips or loosens an assertion. The changes to
  `gates/test/manifest.test.ts` and `gates/test/integration/test-workflow-evidence.test.ts` are additive widenings
  (nested plant paths, the component story-path pattern) with matching stricter pins; the widened
  `implementationStoryPath` regex rejects absolute, glob, pathspec and non-story paths, and the new negative cases
  pin that.
- **Assertions are observable and can fail**: the architecture-rules suite asserts the exact `{ code, out, err }`
  of the gate binary per planted violation and per could-not-run input; the inventory suite pins sorted,
  byte-stable regeneration, the committed inventory's 53 elements, and three rejection paths; the baseline suite
  pins the committed bytes, the 12 non-class CEM exports and the `@internal` exclusions; the flatten suite pins the
  migrated emit, the flat-tree identity and idempotence. No conditional assertions, `skip`/`only`, snapshot-only
  assertions or mock assertions in the new tests.
- **Sample run** (this review, at head): the four phase-2 node suites pass — 4 files, 44 tests, exit 0.
- **Mutation**: `mutation_command` is set, but a full `gate:mutation -- --base bcb7bdc71` run was not re-executed
  for this round; the branch's own mutation receipts (reviews/phase-3 and later records, and the equivalent-mutant
  annotations visible in the changed source, e.g. gates/bin/architecture.ts:31-33 and
  packages/elements/scripts/flatten-dist.ts:26) cover the same code at later heads. Noted, not blocking.

## Checks run

Environment: Node 26 and pnpm from /opt/node26/bin; `OCELLE_CHROMIUM_PATH` set per phase 1's R-03 record.

| Check | Result |
|---|---|
| `pnpm exec vitest run` on the four phase-2 node suites (architecture-rules, inventory, public-api-baseline, flatten-dist) | exit 0; 4 files, 44 tests passed |
| `pnpm exec vitest run gates/test/manifest.test.ts gates/test/integration/test-workflow-evidence.test.ts` | 101 of 102 passed; the one failure is pre-existing at the base (R2-03) |
| Root typecheck: `pnpm exec tsc -p tsconfig.json --noEmit` | exit 0 |
| ESLint on the phase's changed scripts, tests and gate | exit 0 |
| Gate registration | `gates/gates.json` at dc29ea471 contains no `architecture` entry (registration lands with phase 4, ed5364ab9), as T006 and the phase purpose require |
| Tasks | T003-T010 and T020 all ticked in tasks.md; each task's named outputs exist in the diff (gate binary, inventory + generator + script, baseline + generator + script, rationale.md, story-evidence widening, flatten-dist + build wiring, plants record) |
| Plan/contracts | The inventory, baseline and gate shapes follow contracts/architecture-gate.md and contracts/component-inventory.md; rationale.md records the four known conflicts with the #151 operator decisions (overlay→icon removed; helpers and `Row` to `src/shared/`), matching conflict-decisions.md |
| Constitution | No element code, no I/O in elements, no tokens or brand surface touched by this phase; Principle IX's boundaries are the phase's subject and the gate scaffold implements R1-R8 without exceptions (zero-exemption design stated in rationale.md) |
| Plants | plants.md base equals base.sha; recorded exit 2 is the documented cleanup race (R2-02); the `--affected <base> --list` comparison was not re-run because the recorded run's note lines already enumerate the affected set and the race is environmental |

## Earlier findings

No earlier round exists for phase 2; this is round 1.

Verdict: approved