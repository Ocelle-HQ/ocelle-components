# Stock Stryker report ownership checkpoint

T024 starts from the signed test-only red `76ed6e62` and the real stock report-writer comparison recorded in the phase evidence. The work is scoped to stock child report ownership. The original mutation selection and retry and workflow tasks retain their documented gates. [Recorded red](partial-red-evidence.md) · [Tasks](../../tasks.md)

The overlapping #127 candidate is `6e04d68374bf906ae34306cbfce11cadaaf8b31a` against main `c105fc846ff00d4d4ca9b106d3e378fc0f16bbfb`. Its `gates/bin/mutation.ts` differences cover argument admission, the initial diagnostics and group loop, report inventory output, and the real runner adapter, including baseline ranges 164–253 and 300. Its `gates/lib/mutation/report.ts` differences include first-run diagnostics, compact inventory and report parsing. The T024 owner has the shared stock report write slot while the published #127 candidate is being judged in hosted CI. Reconcile the first-run group, exact immutable report input and output contracts with the exact integrated #127 revision before accepting a combined candidate. Preserve the recorded histories and matching standard and advisory outcomes. [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127)

## Exact local stock verification

The executable revision was `36c57d4981f90f9c99bfab1523342960db8486ee`. Its native evidence is paired with the signed tests-only revision `76ed6e622da468449e24476f7729d011fe45b5c7`, which reached 107 failing assertions. That red included the final blocker comparison in `owns both complete original reports when identical selections finish in reverse launch order`. [Reached assertions](partial-red-evidence.md) · [Reverse-writer test](../../../../gates/test/integration/mutation.test.ts#L317)

The entire `gates-integration` project file `gates/test/integration/mutation.test.ts` passed all eight cases with exit 0 in 119.21 seconds. The run used one Vitest worker, Node `26.13.0`, Vitest `5.0.5` and the locally installed Stryker `10.1.1`. The passing cases covered the two whole-diff `NoCoverage` findings, the unreadable entry and missing base diagnostics, explicit whole-file and ranged `--files` selection, and the stale-report and reverse-writer controls. The scoped TypeScript check for the entry and integration test, code lint for both files, and test lint for the integration file each exited 0.

A separate reverse-writer capture at the same revision verified two distinct complete reports with four mutant identities each. In the first invocation, line 1 survived and line 2 was killed. The second invocation produced the inverse. The second invocation completed first and published its bytes at `reports/mutation/mutation.json`. The first then published its own bytes at that path. Both gate invocations exited 1 and emitted their own surviving line at the original red assertion. The whole-file repeat passed this case in 25.05 seconds.

The separate stale-report control started with an earlier diagnostic alias and a stock runner configured to write no report. The alias was removed, the child wrote no report, and the gate exited 2 with the existing missing-report diagnostic. The whole-file repeat passed this case in 12.08 seconds.

| Retained raw evidence | SHA-256 |
| --- | --- |
| Whole stock file Vitest JSON | `44bbcea20c54ff1c3be7a804e6d40f0ab98a5ee789fe2ff32975f6034ceea522` |
| Reverse-writer capture comparison | `680862bea7a9a33adac0120a71b8f7ff93cb7b26eee6a0253a0288b71b9aa67d` |
| Reverse-writer report and alias timeline | `768d69419f1784f181fff07b353a24571019b4490369814888d4f55f4b637dd9` |
| First invocation's complete raw report | `9b3cd1e60bec58cc17fe88e35412ee4de91a0a867ce8502cebab77d00c05fac7` |
| Second invocation's complete raw report | `16d2b33fae0f45fcba7267bb0dd7a81403420d1786130f66d3ce08cb9f4a15b8` |
| Separate stale-report Vitest JSON | `2d326ff8ff510febe5b61e3411cd22b442754f7e1145d3f44d6ec99215d90f6e` |

T024 remains open for independent review. Reconciliation against the exact integrated #127 revision is required before accepting a combined candidate. T005 and T006 remain open for the protected Node and Chromium deadline observations and the complete native Phase 1 red. [Tasks](../../tasks.md)
