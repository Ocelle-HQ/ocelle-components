---
phase: 1
round: 1
verdict: changes_requested
base: d3e130edeb91e6e82e6d746600af36e35a05940d
head: 6a5dff2027a8b408a7e2c895e1ed684e85347392
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R1-01 | blocking | `gates/lib/registry.ts:130–151` | `ciJobNames` reads the first physical line of a direct YAML name and skips continuation lines. I changed `name: Typecheck` to a valid multiline plain scalar with `after renaming` on its indented continuation. An independent YAML parser returned `Typecheck after renaming`, but the real Plants `--verdict` exited 0 with passing reports for all 331 cases. The documented and executable required names therefore differ while the new check is green. | Obtain the complete YAML scalar or reject unsupported name continuation before comparing the label. Add a red aggregate case with passing shard reports and an unchanged contract, and retain its static quoted-name, nested-step and dynamic-name controls. |
| R1-02 | blocking | `gates/lib/ci-checks-contract.ts:14–40`, `:44–51`, `:82–101` | The parser excludes fenced examples but reads the current inventory through other Markdown block boundaries. With the same valid aggregate inputs, `--verdict` exited 0 with the entire required inventory and counts inside an HTML comment. It also exited 0 when four-space indentation rendered both tables as code rather than inventory tables. The live contract can therefore lose the visible table without producing the required drift or syntax finding. | Recognize or reject comments and indented code where the current inventory must appear. Add red cases through the live aggregate and retain valid fenced examples, historical text, CRLF and escaped-delimiter descriptions. |
| R1-03 | blocking | `gates/bin/plants.ts:95–110`, `:647–655` | The fixture reader treats every read failure as absence and substitutes the passing fixture on that basis. I ran the real affected gate on a new pass plant with its own readable registry and workflow but a directory at its `ci-checks.md` path. The original read was unusable, yet the Plant passed using `pass-matching`. The approved fallback is only for an absent override. An unreadable live contract correctly exited 2. | Distinguish a missing fixture input from a present input that cannot be read. Permit fallback only for the actual absence conditions in the plan. Add a real fixture case for a present bad path and retain the genuine absent-override control. |

## Test quality

The test-only commit `d76241c7` recorded 41 located red assertions. The canonical replay preserved all 41 red assertions and showed the final tests on the phase base exit 1 and implementation `552c3f6b` exit 0. The reporting commit adds only the replay evidence. The later test change updates the expected registry inventory by the exact five new Plants without relaxing its partition or order assertions. The robustness fixture explicitly retains its original eight registry cases and their exact results. No replay suites were deferred.

## Checks run

- Independently ran 83 focused registry and Plants unit tests and the two targeted real CLI integrations. All passed. The actual aggregate probes with 331 passing case records reproduced R1-01 and R1-02. A visible missing row produced the intended exit 1, and a live unreadable contract produced exit 2. The affected fixture probe reproduced R1-03.
- Compared the 18 gate IDs, 19 required names and seven helpers in the current files. Also used the full registry and workflow from actual release PR #121 revision `b5729a13536532a3f8573ede8c8ee9e3b8fe5c28` with the equivalent normalized contract. The comparison accepted its 21 gates, 22 required checks and seven helpers, including the escaped callable-base expression. This check exercises the comparison format. The integrated release branch still needs to reconcile its FR-020 and fixture references and run normal CI.
- Verified the phase's 13 judged registry Plants and scoped 11 killed mutants. Repeated the affected selection, which matched all 331 cases and judged none. Full hosted Plants and Mutation remain required. The scoped records also show passing typecheck and lint.
- Verified change scope, sign-off and whitespace. The phase introduces no new required check or workflow behavior.

## Earlier findings

This is the first review round.
