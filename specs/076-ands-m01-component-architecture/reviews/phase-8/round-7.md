---
phase: 8
round: 7
verdict: approved
base: 4b248bf739
head: 9a497d240
tdd_check: fail
---

# Phase 8 review, round 7

This round reviews the round-6 fold — 2aecf766e ("fix(076): regenerate the manifest for the ChildList extraction"),
b93f98cbd ("fix(076): teach the test-lint rule the assertion-absorbing helpers") and 9a497d240 ("fix(076): add the
trailing newlines the fold's two files missed"), over `4b248bf739..9a497d240` — the discharge of round 6's findings
R6-01, R6-02 and R6-03. The fold is four files, +27 −9: the regenerated CEM manifest, the test-lint rule option, and
the two missing trailing newlines. No runtime behaviour changes anywhere in the range. Both project gates that were
red at the round-6 head are green at this head, verified by this reviewer running them. All three round-6 findings
are resolved; no new findings. `tdd_check: fail` remains the phase's process record (`tdd-check.json`: "no base.sha:
the phase was not started by the story workflow"), the same record rounds 1, 4 and 6 carried — the fold changes no
test and no behaviour, so no red commit is owed.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|

No blocking findings, no notes.

## Test quality

`tdd-check.json` is `fail` for want of a `base.sha` — the process record above, not a red/green failure. The fold
touches no test file: the manifest is a generated metadata artifact, the lint option is configuration, and the
newline fix is whitespace. No red commit is owed for a fold that changes no behaviour.

The test-lint fix teaches `vitest/expect-expect` the three helpers the round-5/6 dedup moved assertions into
(`eslint.test.config.ts:26`). Verified the helpers are genuine assertion-absorbers, not vacuous shells: `afterWait`
(notice-rules.test.ts:65-69) advances the clock then asserts the live-region state with `expect(...).toEqual`;
`stateIs` (anchored-popover-lifecycle.test.ts:46-49) asserts the popover-open state and the `aria-expanded`
attribute; `toggleTo` (:52-55) clicks and delegates to `stateIs`. The rule is not weakened: the plugin's default
`assertFunctionNames` for `expect-expect` is `["expect"]` (@vitest/eslint-plugin dist, the rule's destructuring
default), and the supplied list is that default plus the three helper names — `expect` still counts, the typecheck
extension that would add `expectTypeOf`/`assertType` is not enabled (no `expectTypeOf` in the trees, no `typecheck`
setting), and no other rule in the file changed. No `eslint-disable`, `test.skip` or `test.only` anywhere in the
fold's diff (grep count 0).

## Checks run

- `gate:manifest` — pass at head 9a497d240 (exit 0, "53 elements checked, no finding"), run by this reviewer; was
  the R6-01 blocker at the round-6 head.
- `gate:test-lint` — pass at head (exit 0, "684 files checked, no finding"), run by this reviewer; was the R6-02
  blocker at the round-6 head. The tree is unchanged after both runs.
- Manifest delta inspection — the 24-line diff of 2aecf766e is exactly the declaration move 2ce0ce8e7 made and
  nothing else: `inheritedFrom: { module: "dist/child-list.js", name: "ChildList" }` on the `label` property and
  attribute of both `ocelle-event-timeline` and `ocelle-evidence-chain`, and `superclass: ChildList` (replacing
  `LitElement`) on those two elements — the four members R6-01 named, plus the two superclass records.
- Fold scope — `git diff 4b248bf739..9a497d240 --stat` is exactly the four files above; the lint-config diff changes
  one rule option and the header comment; the newline fix removes both "\ No newline at end of file" markers and both
  files now end in `0a` (byte-checked). No runtime behaviour changes in any of the three commits.
- Sign-off — all three fold commits carry the `Signed-off-by: MOES-Media` trailer.
- Not run (operator contract): the full test suite, `gate:mutation`, the visual and axe gates; the fold changes no
  component source, build config or style file, so the other gates' round-6 green results stand.

## Earlier findings

Round 6 recorded three findings; each is resolved as claimed:

- **R6-01 (blocking, manifest gate red) — resolved.** 2aecf766e regenerates the manifest; the gate exits 0 at head
  with no finding (verified by this reviewer), and the delta is confined to the ChildList declaration move.
- **R6-02 (blocking, test-lint gate red) — resolved.** b93f98cbd adds the helper names to `expect-expect`'s
  `assertFunctionNames`; the gate exits 0 at head over 684 files (verified by this reviewer). The round-6 note that
  the tests are not vacuous holds: every helper body carries its own `expect` assertions (see Test quality).
- **R6-03 (note, missing trailing newlines) — resolved.** 9a497d240 adds the final newline to `shared/child-list.ts`
  and `test/suite.ts`; both files now end in `0a`.