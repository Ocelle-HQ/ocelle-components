---
phase: 1
round: 1
reviewer: reviewer-renata
contract_check: pass
mutation_check: fail
checks_check: pass
plants_check: pass
verdict: changes_requested
base: 70cff30301c59c15f7a05e454f86aaa705e5af02
head: d27f87f2753989be5c75b5df551de41c33a9252b
tdd_check: pass
architecture_digest: 44a8afd836c473738e53951533af1a3592fec387bcc9a06d77211f2f9531e282
---

# Phase 1 review, round 1

Independent correctness and test-quality review of the W1 phase diff `70cff3030..d27f87f27`
(23 files: the architecture registry, the R-09 inventory-join tool and its co-located test, the
test-classification inventory, baseline fixtures, plant-ownership, the edge reconciliation,
phase evidence and the tasks.md checkbox flips). Architecture receipt run first:
`bash tooling/speckit/bin/architecture-check.sh phase-status 1` returned `ready=true`,
`blocking=0`, digest `44a8afd8…e282` (recorded above); its committed receipt
`reviews/phase-1/architecture-1.json` is complete, round 1, base/head as given, findings empty —
no Andy blockers to carry. `tdd-check.sh 1` was re-run at this head (the committed record was
stale at `e5329e66c`): status `pass`, `head_exit 0`, `final_tests_on_base_exit 3`,
`final_tests_on_scaffold_exit 1`, `problems []` (check-head.log, check-red-phase.log,
check-final-tests-on-base.log, check-final-tests-on-scaffold.log, tdd-check.json re-recorded).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | packages/elements/scripts/check-test-inventory.ts:79-133 | The required mutation gate fails on the exact candidate content: CI run https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52820653156 (head `e5329e66c`, tree content-identical to this HEAD modulo reviews/) reports `Mutation testing: failure` with 24 surviving mutants in the new tool — shards `61-90`, `91-120`, `121-138` failed (lines 79, 80, 82, 83, 85×2, 89×5, 101, 102×4, 103×4, 126×2, 129, 133); shards `1-30`/`31-60` passed. No equivalent-mutant records exist (the run lists none; the only disable record is the reasoned `:137` process-boundary suppression). My probes (check-mutation-probes.log) exhibit valid distinguishing inputs for every cluster: malformed row/gate wave guards (P1/P1b), out-of-scope project exclusion (P2), instance-label stripping (P3), stay-scenario scheduling (P4), later-wave target strictness (P5), project-key join (P6), inventory/plan validation guards (P7/P8), stdout line format (P9). The `:85`/`:102` `"stay"`-literal mutants are equivalent only under the argument that a plan entry named `stay` (or a scheduled row with target `stay`) is not producible by the vitest plan generator or the row contract — and even those are killable by synthetic-input tests, so a distinguishing test is possible for all 24. | Kill every survivor with distinguishing red-green tests in `packages/elements/test/node/check-test-inventory.test.ts` (the probe inputs above are ready-made cases), or record equivalence with a reason in the repo's accepted next-line record form for the `stay`-literal cluster only; then re-run `pnpm run gate:mutation -- --base 70cff30301c59c15f7a05e454f86aaa705e5af02` (or an authorized CI sweep on the new candidate) to green before the phase can be accepted. |
| R1-02 | note | reviews/phase-1/plants.md:6 | The plants receipt records `candidate: adb9d8ae…` but the cited run 52780191971's tested `headSha` is `7392de2f…` — the pre-reorder alias of the same commit (identical message). `git diff 7392de2f adb9d8aea` is empty: the trees are byte-identical, so the judged content equals the recorded candidate and HEAD's source (adb9d8aea..HEAD and e5329e66c..HEAD touch only reviews/phase-1/). Verified, not blocking; future receipts should name the tested SHA (or both, with the tree-identity proof) so the record is self-contained. | Record the tested commit SHA in plants receipts (or the alias plus an explicit tree-identity note). |
| R1-03 | note | (local) `pnpm run gate:mutation -- --base 70cff3030…` | The local mutation run is environmentally blocked: exit 2, `initial test run (stryker.config.json): failed tests` before any classification (no Stryker report written; check-mutation-local.log). Preserved as a separate receipt per the procedure; the authoritative full-sweep evidence is the CI run above (all five mutation shards executed on the exact candidate content — the complete required selection for the phase's only changed TS source file). | None — evidence limit recorded; classification rests on the verified CI sweep. |

## Contract fidelity

Task-by-task mapping (all nine Phase 1 tasks ticked; the tasks.md diff is a single hunk of
`[ ]`→`[X]` flips with no text change, verified against the base blob):

- **T001 registry** — `packages/elements/architecture.json`: 53 placements, layers 19 atoms / 21
  molecules / 7 organisms / 6 templates (FR-007 counts), `sameLayer` exactly the four documented
  edges, `skipLayer` exactly the four named edges, `sharedBoundaries` = overlay→ocelle-icon, and
  `Row`/`setContextSidebarCompact`/`setNavItemPresentation` present in publicExports (R-10/
  PLAN-ARCHITECTURE-2-002). Matches `edge-reconciliation.md`'s observed graph (18 component→
  component edges = 10 downward-adjacent + 4 sameLayer + 4 skipLayer; 12 side-effect element
  imports; 1 shared→component; no cycles) — zero upward edges (FR-008), zero undocumented edges
  (FR-011/FR-012 at the W1 data level).
- **T002 inventory** — `inventory/test-classification.json`: 324 rows = 261 test rows (elements
  176, elements-browser 63, elements-node 10, elements-touch 7, elements-build 4,
  elements-browser-file 1 — the six scoped projects) + 63 scenario rows (project `n/a`: 30 movers
  W4-W7, 33 stays), full-path keys, `missionAdded` exactly the one new test
  (check-test-inventory.test.ts). The regenerated plan at HEAD has 11 `elements-node` entries =
  10 classified rows + the mission-added test, consistent with the allowlist semantics.
- **T003 baselines** — dist-file-list 273 entries, story-ids 452, `custom-elements.sha256`
  re-verified at HEAD (`285998c6…` identical), vitest-plan-6.txt 466 entries equal to my
  regenerated plan's inventory.
- **T004 reconciliation** — `edge-reconciliation.md` agrees with the registry in both directions
  (read against `architecture.json`; the two upward-under-draft edges are the documented R-01
  reclassifications, no code change).
- **T005 plant ownership** — `inventory/plant-ownership.md`: all 335 plant directories enumerated,
  47 element-source references classified per tree, no live dependency, no blanket exemption
  (FR-022).
- **T006/T007 tool + test** — the join implements `contracts/test-classification.md` §Reconciliation
  proof exactly: scope = the six `elements*` projects (out-of-scope entries never fail — probe P2),
  join key `file ∪ target`, undiscovered/extra-plan-entry red conditions, per-wave strictness,
  scenario rows reconciled outside the plan join on tree existence, mission-added allowlist.
  Independently run on real data: regenerated plan (466 entries, revision d27f87f27) + committed
  inventory at W1 → exit 0 (the checkpoint's R-09 reconciliation, verified by me, not taken on
  trust). The `environment`/`owner`/`suffix`/`rewrites` fields are data later waves consume; the
  contract's executable check keys on project, which is the re-environment vector (suffix map is
  project-deterministic) — no gap found.
- **T008 amendment record** — `reviews/plan/gate-decisions.md` §2 carries the operator SC-007
  APPROVE record; `.specify/memory/constitution.md` is untouched by the diff (landing deferred to
  Phase 10 as required).
- **T009 phase gate** — R-09 join exit 0 (above); quickstart §2 checks applicable at W1
  (typecheck: green locally at HEAD, ~10 s; test-lint/manifest/elements-touch: green in CI run
  52820653156 on the content-identical candidate; architecture/flatten belong to W8/W2);
  affected plants recorded (see Plants below).

Nothing outside the phase changed: the diff adds mission data/fixtures, one tooling script and its
test, reviews/phase-1 evidence, and flips the nine checkboxes. Constitution principles I-VII are
not exercised (no element source, story, token, CSP or release-surface change); Principle VIII is
exercised and see Test quality.

## Test quality

- **Red chain intact**: scaffold `7e53f297` adds signatures only (stub returning `["not
  implemented"]` / `2`, no test file); red `6f3eacce` is test-only (+116) and fails on assertions
  for the right reason (`expected [ 'not implemented' ] to deeply equal []` — recorded in
  tdd-check.json and red-phase.log); `git diff 6f3eacce..HEAD -- check-test-inventory.test.ts` is
  empty — no test was weakened, skipped or rewritten after red; green `96016258` implements the
  join. The re-run tdd-check passes at HEAD with assertion-red on base (exit 3, missing module,
  classified by the structured runner) and on scaffold (exit 1).
- **The eight tests pin the contract's named red conditions** (unmigrated pass, lost file,
  re-environmented file, extra scoped entry, mission-added allowlist, per-wave strictness, absent
  scheduled scenario target, CLI exit codes) against the pure join with synthetic rows and an
  injected `treeExists` — every assertion is observable and falsifiable; no `skip`/`only`, no
  snapshot-only, no mock-assertions.
- **Mutation (Principle VIII non-vacuity): fail** — 24 survivors in the new tool's changed lines
  (R1-01). The committed tests do not exercise: the malformed-wave guards (:79/:80), the
  scoped-project filter (:82), instance-label stripping (:83), stay-scenario scheduling (:89 —
  the committed inventory holds 33 stay scenario rows, so the real join would flag them if the
  mutant landed), the scheduling/project/target predicates (:101-:103), the inventory/plan
  validation guards (:126/:129) or the stdout line format (:133). Probes P1-P9 exhibit valid
  distinguishing inputs for each cluster (check-mutation-probes.log); the `"stay"`-literal pair
  (:85 StringLiteral, :102 StringLiteral, and one `:85` conditional operand) differs only on
  inputs the plan generator cannot produce — equivalence-arguable, but killable by synthetic tests,
  so a distinguishing test remains possible for all 24.
- **Suppression review**: the only disable record in the diff is `:137` `// Stryker disable
  next-line all: process boundary, …` — the repo's accepted form (reasoned next-line record,
  `gates/lib/mutation/records.ts`), identical in kind to `scripts/manifest.ts:415`. The suppressed
  line is a pure process boundary that never executes under vitest (`import.meta.main` falsy); its
  logic (`main`) is tested via injected deps. Accepted in context; it does not cover any R1-01
  survivor.

## Checks run

- **typecheck** (local, HEAD d27f87f27): `pnpm run gate:typecheck` → green, "no type error in the
  files of tsconfig.json".
- **R-09 join on real data** (local, HEAD): `node gates/bin/test-shards.ts plan /tmp/plan-review.json 6`
  (466 entries, revision d27f87f27) + `check-test-inventory.ts <committed inventory> <plan> W1` →
  exit 0.
- **plants selection** (local, HEAD): `pnpm run gate:plants -- --affected 70cff3030… --list` →
  "every plant … (not mapped); 335 of 335 plants selected, none judged" — the selection equals the
  recorded judged set (335); check-plants-list.log.
- **tdd-check re-run** (local, HEAD): status `pass` (tdd-check.json re-recorded at d27f87f27).
- **CI run https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52820653156** — head
  `e5329e66c` (pull_request, branch feat/component-colocation-run4; tree content-identical to HEAD
  modulo 6 reviews/phase-1 files, verified by `git diff --name-only`): `Unit tests: success`
  (shards 0-5 all success), `Plants: success` (aggregate + all 77 shards + plan),
  `Mutation testing: failure` (5 mutation shards on check-test-inventory.ts — 1-30 and 31-60
  success, 61-90, 91-120, 121-138 failed; the complete required selection for the phase's only
  changed TS source), all other gates success (Code lint, Style lint, Test lint, Typecheck, CSP,
  Accessibility, Visual regression, Contrast, Brand rules, Manifest, Prefix, Story config copies,
  Storybook build, Sign-off, Sandbox paths, plants/unit inventories). `Unit tests full suite
  comparison: skipped` — opt-in by design (`ci.yml:101` requires a PR-body marker), not a required
  check. The post-`e5329e66c` commits (0c7480978, d27f87f27) touch only reviews/phase-1/, which no
  check scope globs; the run is same-candidate evidence for this HEAD.
- **CI run https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52780191971** (the plants
  receipt's run) — tested `headSha 7392de2f` (pre-reorder; tree byte-identical to the recorded
  candidate `adb9d8aea`, `git diff` empty): `Plants: success` (plan + all 77 shards + aggregate;
  the receipt's recorded command is the repo's own CI aggregation step, ci.yml:433); `Unit test
  shard (5): failure` (pre-reorder flake; superseded — run 52820653156 shows all unit shards
  success); mutation shards failed (the then-known R1-01 condition). Receipt base = base.sha ✓,
  recorded plants exit 0 ✓ (the Plants aggregate did succeed; the run's overall failure is the
  mutation/unit gates, outside the plants receipt's claim).
- **CI run https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52774639866** — head
  `94fcecb28` (pre-reorder): mutation failure as above; unit shards success in the run's final
  state. Historical context only.
- **local mutation gate** (HEAD): `pnpm run gate:mutation -- --base 70cff3030…` → exit 2,
  initial-run test failure before classification (environmental; check-mutation-local.log) —
  preserved as a separate receipt; the CI sweep above is the authoritative full-selection evidence.
- **probes**: disposable `/tmp` probes (not committed as source) against the real module —
  P1/P1b malformed waves throw; P2 out-of-scope `gates` entry excluded ([]); P3 instance-labelled
  entry discovered; P4 stay scenario row clean with a realistic `treeExists`; P5 later-wave row with
  target in plan at an earlier gate → undiscovered; P6 scheduled row under a wrong-project entry →
  undiscovered; P7/P8 malformed inventory/plan throw; P9 exit 1 with 4 stdout lines; P10 a plan
  entry named `stay` is flagged (the only `:85`/`:102`-literal delta, an input the generator cannot
  produce). Output: check-mutation-probes.log.

## Plants

`reviews/phase-1/plants.md` base = base.sha ✓; CI receipt (source ci, run 52780191971, exit 0) —
independently verified above (aggregate + 77/77 shards + plan success; candidate tree byte-identical
to the tested commit and to HEAD's source); local `--affected --list` selection (335 of 335) equals
the recorded judged set. The candidate-line mismatch is R1-02 (note). plants_check: pass.

## Earlier findings

None — this is round 1; no earlier round exists for this phase.