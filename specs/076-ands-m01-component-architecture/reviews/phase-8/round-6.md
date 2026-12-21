---
phase: 8
round: 6
verdict: changes_requested
base: f55f91aadb
head: 2ce0ce8e7
tdd_check: fail
---

# Phase 8 review, round 6

This round reviews the round-5 fold — the operator decision `full` (round-5.md) carried out in 557b2a6d7, 6869d44bb,
3f3677879, 160189ecf and 2ce0ce8e7 (`f55f91aadb..2ce0ce8e7`) — against the three decision items recorded in
`round-5-fixes.md`. The fold's extractions are behaviour-identical as claimed (verified line by line), the jscpd
proof reproduces exactly, and the comparator and S4036 fixes are present and correct. Two project checks that were
green at the fold base are red at the head: the manifest gate (the CEM manifest was not regenerated after the
ChildList extraction) and the test-lint gate (the test-setup extraction left 16 helper-delegating test bodies
without visible assertions). Both are blocking. `tdd_check` is `fail` as a process record only — `tdd-check.json`
reports "no base.sha: the phase was not started by the story workflow", the same record rounds 1 and 4 carried; no
red/green failure is at issue, the fold being behaviour-identical by the round-5 decision's own scoping.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R6-01 | blocking | packages/elements/custom-elements.json | The manifest gate is red at head: `node gates/bin/manifest.ts` exits 1 with 4 stale findings — `ocelle-event-timeline.attribute.label`, `ocelle-event-timeline.property.label`, `ocelle-evidence-chain.attribute.label`, `ocelle-evidence-chain.property.label` differ from the generated manifest. Cause: 2ce0ce8e7 moved both lists' `label` declaration into the new `shared/child-list.ts` base, so the generator now records `inheritedFrom: { module: "dist/child-list.js", name: "ChildList" }` on those members and `superclass: ChildList` on both elements; the committed manifest was not regenerated. The gate is green at base f55f91aadb (exit 0, "53 elements checked, no finding"; regeneration byte-identical). | Regenerate with `pnpm --filter @ocelle/elements run manifest` and commit the result (the delta is confined to the two elements' `label` members and `superclass`). |
| R6-02 | blocking | packages/elements/src/components/atoms/ocelle-notice/notice-rules.test.ts:305 (+13 more), packages/elements/src/components/organisms/ocelle-anchored-popover/anchored-popover-lifecycle.test.ts:138,146 | The test-lint gate is red at head: `node gates/bin/test-lint.ts` exits 1 with 16 `vitest/expect-expect: Test has no assertions` findings — 14 tests in notice-rules.test.ts that delegate their assertions to the new `afterWait` helper and 2 in anchored-popover-lifecycle.test.ts delegating to `toggleTo`/`stateIs` (all from 3f3677879). The gate is green at base (exit 0, "679 files checked, no finding"). The tests are not vacuous — every moved assertion reappears inside a behaviour-identical helper — but the gate the repository enforces fails. | Make the rule recognise the helpers (`"vitest/expect-expect": ["error", { assertFunction: [...] }]` in eslint.test.config.ts:24, naming `afterWait`, `toggleTo`, `stateIs` and any other assertion-absorbing helper), or keep the assertions visible in the test bodies. |
| R6-03 | note | packages/elements/src/shared/child-list.ts, packages/elements/test/suite.ts | The fold's two added files lack the trailing newline every other source file in the tree ends with (`git show` prints "\ No newline at end of file"). Cosmetic. | Add the final newline while folding R6-01/R6-02. |

## Test quality

`tdd-check.json` is `fail` for want of a `base.sha` — the phase was not started through the story workflow, the
process record rounds 1 and 4 also carried. The fold claims no behaviour change (round-5.md: the compare functions
and the dedup extractions are behaviour-identical and covered by the existing tests), so no red commit is owed.

Test files changed since base: only 3f3677879 (19 files). Diff inspection shows no assertion deleted, weakened,
skipped or loosened: every removed `expect` reappears inside a behaviour-identical helper (`afterWait`, `stateIs`,
`toggleTo`, `inProcessSuite`, `required`, `axeInternalsRole`, `recordLoopErrors`); no `skip`/`only` was added; no
assertion-free test body in the vacuous sense. The helper delegation is what test-lint flags (R6-02) — the gate's
own no-assertion detection is doing its job, the fix is to teach the rule the helpers.

Spot-runs (this reviewer): `gates/test/architecture.test.ts` — 42/42 pass, covering the `taggedComponentEdges`
generator extraction in the architecture gate; `packages/elements/test/node/inventory.test.ts` — 13/13 pass,
covering the S4036-pinned writer and the byte-identical inventory regeneration at the recorded base, including the
new `shared/child-list.ts` record and its two consumers. These agree with the fold's pinned runs (gates 17
files/908 tests, elements 23 files/868 tests). The mutation gate was not run (operator contract); the Stryker
next-line records were verified re-anchored by diff inspection: `gates/bin/architecture.ts` (the guard and the
shared-edge guard keep their comments directly above the same statements), `shared/child-list.ts` (`label`
ObjectLiteral, `attributeChangedCallback` ConditionalExpression), `shared/selection.ts` (`focusLeft`), and the
comparators' own EqualityOperator disables added with 557b2a6d7.

## Checks run

- `gate:typecheck` — pass ("no type error in the files of tsconfig.json").
- `gate:manifest` — **fail at head** (exit 1, 4 stale findings); pass at base f55f91aadb (exit 0, 53 elements). → R6-01.
- `gate:test-lint` — **fail at head** (exit 1, 16 findings in 2 files); pass at base (exit 0, 679 files). → R6-02.
- `gate:architecture` — pass ("53 elements checked, no finding"): the inventory including `shared/child-list.ts`
  and its consumers is consistent with the tree.
- `gate:pins` — pass ("5 manifests checked, no finding"). `gate:prefix` — pass ("1279 files checked, no finding").
- `gate:plants --affected f55f91aadb --list` — "347 of 347 plants selected, none judged" (the fold touched a shared
  gate source, `gates/lib/plant-judge.ts`), matching `plants.md`'s full-set precedent (receipt run `50534852085`,
  every plant shard green); plants not re-judged, per the operator contract.
- jscpd reproduction — `npx --yes jscpd@4 --min-tokens 50 --reporters console --silent packages/elements/src/components
  packages/elements/scripts gates/bin gates/lib` reports "25 exact clones with 245(0.56%) duplicated lines in 308
  files", exactly as `round-5-fixes.md` records.
- Sign-off — all five fold commits carry the `Signed-off-by: MOES-Media` trailer.
- Comparator sweep — no comparator-less `.sort()` remains in `packages/elements/src` or `packages/elements/scripts`;
  the five remaining in `gates/bin` (csp.ts:236, mutation-config-shadow.ts:114, pins.ts:106, prefix.ts:128,
  test-shards.ts:27) are pre-existing lines in files this PR never touched (mutation-config-shadow.ts was touched,
  but only its import and `record()` lines) — not new code for Sonar.
- Not run (operator contract): the full test suite, `gate:mutation`, the visual and axe gates; `gate:lint` and
  `gate:style-lint` (the fold's record claims gate:lint clean over 1001 files, and the fold changes no style
  file); `gate:csp` (no build-config or fixture change; component sources behaviour-identical).

## Earlier findings

Round 5 was the operator round recording the decision `full` and carried no findings; `round-5-fixes.md` records
the resolution of the three decision items. Checked against the fold:

- **D reliability, 7 x typescript:S2871 — resolved as recorded.** 557b2a6d7 gave every string `.sort()` in the
  touched trees the code-point comparator the argument-less sort itself used (byte-identical ordering); 160189ecf
  followed with the two gate sites the scan revision did not list (`gates/lib/entries.ts`, `gates/lib/visual-verdict.ts`).
  The sweep above finds no comparator-less string sort left in the scanned new-code trees.
- **B security, 1 x S4036 — resolved as recorded.** 6869d44bb pins the inventory writer's `git rev-parse` to
  `PATH=/usr/local/bin:/usr/bin:/bin` with the rest of the environment passed through; covered by
  `test/node/inventory.test.ts` (spot-run green).
- **Duplication, 8.6% new code — resolved as recorded.** The jscpd proof reproduces (245 duplicated lines, 0.56%);
  the extractions are behaviour-identical by diff inspection (the `ChildList` base for the two lists, the
  `shared/selection.ts` helpers, `roleInside`, `siblingValue`, the gates' `detail()` and `record()`, the
  architecture gate's edge-loop generator, plant-judge's `difference()`), and public exports and DOM are unchanged
  (the CEM member set is unchanged — only `inheritedFrom`/`superclass` metadata, per R6-01; the architecture gate
  is green). The families left cloned carry recorded reasons in `round-5-fixes.md`.
- **New this round:** the fold left two project gates red that were green at its base — R6-01 (manifest) and
  R6-02 (test-lint). These are the blocking findings of this round.