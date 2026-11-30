# Phase 3 review round 2 fixes

Review: `round-2.md` (changes_requested: R2-01 blocking, R2-02 and R2-03 notes).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | fixed | Not a red run: the finding is a missing test, and the code was right (speckit-story-fix step 3). The fix commit adds the case "dry-run-graph: the dry run's prepare is a list, not a mapping: every finding names the job's line" to the `edges` table of `gates/test/release-workflow.test.ts`. It passes on the reviewed code. With `} else return at;` replaced by `}` by hand, it fails: the "step 1 differs" finding names the line after `prepare:`, not `prepare:`. | `gates/lib/release-workflow-rules.ts`, `line()`: the comment now gives the real reason for the branch (a list read by a name ends the path, and the dry-run-graph path `jobs.<id>.steps.<n>` of a job written as a list must name the job's line). The branch is a block again (`} else { return at; }`), so Stryker makes its BlockStatement mutant, and the new case kills it. No behaviour changed. |
| R2-02 | fixed | - | `line()`: the `if (item === undefined) return at;` and its `ConditionalExpression` record are gone, by an equivalent rewrite. A missing item has no line (`lineAt(undefined)` is undefined, so `?? at` keeps the line), and its undefined node ends the path at the next key through the `else` above. So no record covers the non-equivalent `→ true` mutant any more. `release-workflow-rules.ts` now has 6 equivalent records. |
| R2-03 | note, no change | - | Left to the operator, as the review says. |

## Tests

The new case expects five findings, each on the line of `  prepare:` in the changed dry run:
`prepare-needs-gates`, and the `dry-run-graph` findings for needs, outputs, runs-on and step 1. Only the step-1
finding's path goes through the list (`["jobs", "prepare", "steps", 0]`); the fall-through mutant moves it to the
next line.

## Mutation

`pnpm run gate:mutation -- --base 3b4a8528fad7385d6ca61644182fcd71bca0fc65 --files gates/lib/release-workflow-rules.ts`,
detached (`setsid nohup`), on the working tree with the fixes:

- `1228 mutants on the changed lines of 1 file, none survived; 10 timeouts, 220 compile errors, 0 zero-mutant entries; 6 equivalent records`;
- the `else` block of `line()` (`:112`) now has its BlockStatement mutant, and the run reports it Killed;
- the 10 timeouts are path and name constants (`:11-14`, `:17-20`, `:45`, `:57`), and a timeout passes the gate;
- the 6 records are those of round 1, less the one R2-02 removed.

## Checks run

Run on the fix tree:

- `gate:typecheck`, `gate:lint`, `gate:test-lint` and `gate:sandbox-paths` exit 0.
- `gate:release-workflow` reports "8 files checked against 28 rules, no finding".
- vitest on the 15 files of `test-scope.txt` (`gates` and `gates-integration`): 630 tests pass (629 and the new case).

- No plant run: the gate's behaviour and the plants are unchanged, so `plants.md` stays as it is.
- `ci.yml` is unchanged, so no re-pin is needed (#112).
- The `red-phase.log` files stay uncommitted, as asked.
