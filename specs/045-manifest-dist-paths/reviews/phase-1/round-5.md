---
phase: 1
round: 5
verdict: approved
base: bd232e11b4f73d5c445b0e19b2f5dc7f83116c09
head: acbe5e6
tdd_check: pass
---

# Phase 1 review, round 5

Scope: this round judges only operator round 4's finding O4-01 and its fix, commit f591709 (T022).

`tdd_check: pass` is the recorded pre-merge check at df459c9. The operator decided in round 4 to "Keep pre-merge evidence", and the replay with main pinned conflicts, so I did not run `tdd-check.sh` again. As instructed, I also did not run mutation or plants myself.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R5-01 | note | specs/045-manifest-dist-paths/reviews/phase-1/round-4.md (operator's first answer) | The operator's first answer asks for a red test "proven by red.sh". That cannot be done here. The generator already rejects the reference correctly, so a tests-only commit would pass against the existing code, and `red.sh` would refuse it as not red. The O4-01 row itself leaves the evidence to the reviewer. Below I accept hand-applied-mutant evidence in place of a red commit. This is the same standard as round 1's coverage fixes R1-03 to R1-06. | None. |
| R5-02 | note | gates/test/integration/manifest.test.ts | Head acbe5e6 also holds the landing's merge resolution of this integration test, which belongs to #134. It is outside O4-01, and I have not judged it here. The landing review judges it. | None. |

No blocking finding.

## Test quality

**The test** is at packages/elements/test/node/manifest.test.ts, in the `normalise(raw, names, exists): references the walk leaves alone …` describe: `rejects a named re-export of ../outside.ts as outside src/, not as a package specifier, without asking exists`. It does what O4-01 required:

- The fixture is a named re-export: export `name` "Outside", not `*`, with module `../outside.ts`, in `src/ocelle-a.ts`.
- It expects exactly `new Error('src/ocelle-a.ts: reference "../outside.ts" resolves outside src/')`.
- It records `exists` as `calls` and asserts `[]`.

**The `calls` assertion holds.** `shippedModule` runs the walk, `shipped(...)`, before it builds the definition export, and building that export is the only other place `exists` is asked about `src/ocelle-a.ts`. The throw therefore comes before any `exists` call.

**The test reaches line 131 for the right reason.**

- With the real `sourceReference` (`/^(?:\.{1,2}\/|\/|src\/)/`), `../outside.ts` matches. `withPackages` leaves it as a module, and the walk sends it to `shippedPath`, which rejects it as outside `src/` before calling `exists`.
- With the mutant `/^(?:\.\/|\/|src\/)/`, `../outside.ts` does not match: `\.\/` needs `./` at position 0, and the string starts with `..`. `withPackages` then moves it to `declaration.package`, the walk skips it, and nothing throws. That is exactly the failure the orchestrator reproduced: `expected function to throw an error, but it didn't`.

The test is not vacuous. It has no conditional, no `skip` or `only`, it asserts on the unit and not on the double, and it does not swallow the error.

**Does the evidence stand in for a red commit? Yes.** Constitution VIII requires a behavioural fix to start from a failing test. Here there is no behavioural fix: f591709 changes only the test file, `round-4-fixes.md` and the T022 tick, and `scripts/manifest.ts` is untouched. The purpose of red evidence is to prove that the test can fail on the behaviour in question. That is proven by three things:

1. The mutant applied by hand, which reproduces the defect O4-01 names, makes the test fail. The implementer recorded this and the orchestrator reproduced it: 1 failed, 141 skipped.
2. Reverted, the test passes.
3. The mutation run on `scripts/manifest.ts` against origin/main gives `164 mutants on the changed lines of 1 file, none survived; 7 timeouts, 59 compile errors, 0 zero-mutant entries; 0 equivalent records`. That is the implementer's run. I did not run mutation again, as instructed.

**Nothing else changed.** In f591709, `manifest.test.ts` only gains these 7 lines. No earlier test is altered, skipped or loosened.

## Checks run

- `vitest run --project elements-node packages/elements/test/node/manifest.test.ts` at acbe5e6, with Node v26.13.0 first on PATH: 142 passed.
- `git show f591709`: changes only the test, `round-4-fixes.md` and `tasks.md`. T022 is ticked and its work is present.
- `git log bd232e11..HEAD -- packages/elements/scripts/manifest.ts`: the generator's last changes are the phase 1 green commit and the landing merge d5ef6c5. Nothing came after the merge.
- Not run, as instructed: `tdd-check.sh`, `gate:mutation`, `gate:plants`.

## Earlier findings

- **O4-01 (blocking, operator round 4): resolved.** The `normalise` coverage test for a named re-export of `../outside.ts` exists and pins the exact rejection and that `exists` is not called. It kills the Regex mutant at packages/elements/scripts/manifest.ts:131, per the hand-applied evidence and the mutation run recorded in round-4-fixes.md, which I accept in place of a red commit (R5-01).
