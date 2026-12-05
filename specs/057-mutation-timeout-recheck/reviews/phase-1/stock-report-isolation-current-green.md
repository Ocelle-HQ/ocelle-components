# T024 current-main scoped stock green

The executable candidate was `61dda374834e2ac129d99ec909d06d2a294e4cd4`, tree `e2db652f3b8a286ec4926388e2eb6a3efe2d066c`, on main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b`. Its ordinary gate source blob is `9a446d3bab8ad2559d50430758f267c50fb05899`. The integration fixture is unchanged from the signed tests-only red. [Reached current red](stock-report-isolation-current-red.md)

The scoped native `gates-integration` run of `gates/test/integration/mutation.test.ts` exited 0 with two passed, zero failed and nine skipped. The raw Vitest result SHA-256 is `2efd4f06d48e43b2b44c2a35c81371806bc2eda48e87966a5ca7e870e680017c`.

| Exact case | Result |
| --- | --- |
| `mutation gate (gates/bin/mutation.ts) deletes an earlier run's report: a Stryker run that writes none exits 2 (review round 1, R1-01)` | Passed in about 14.12 s. The no-report child yielded the existing missing-report diagnostic and left the stale alias absent. |
| `owns both complete original reports when identical selections finish in reverse launch order` | Passed in about 36.20 s. Both independent reports, reverse completion, original exit-1 responses, successful initial-run diagnostics and the final distinct survivor comparisons passed. |

The ordinary no-coverage and scope/refusal controls, whole-file and ranged selections, standard/compact paired control and initial-run failure/deadline cases were skipped in this focused run. Full parity, exact required CI, independent review and landing remain pending. The protected runner work in T009 and T010 remains separate and open.
