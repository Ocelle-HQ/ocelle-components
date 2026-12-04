---
phase: 1
round: 8
verdict: approved
base: d3e130edeb91e6e82e6d746600af36e35a05940d
head: 8a29bab7147c4f90247b3d9ba5090a02b27f9087
tdd_check: pass
---

# Phase 1 review, round 8

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R8-01 | note | [T011](../../tasks.md#phase-1-check-the-ci-contract-against-the-registry) · [Hosted corrections](round-7-fixes.md) | The required hosted Mutation ledger reports the earlier candidate. The local replacement probes, exact replay and registry Plants establish the stated scopes. Full Mutation and the remaining required checks on the exact final hosted candidate are still outstanding. | Retain the prior run attribution and keep T011 open for the exact complete hosted results. |

## Test quality

The only changed parser behavior is admitting the complete physical Markdown fence info string. The signed two-case red reaches the same live contract assertion for U+2028 and U+2029. The corrected prefix match recognizes the fence on that physical line, with the same delimiter, run length, indentation and closing whitespace rules. Backticks inside backtick info still invalidate the opener, while tilde info permits them. The retained cases continue to reject duplicate tables and distinguish comments, HTML blocks and literal code. [Parser](../../../../gates/lib/ci-checks-contract.ts#L79) · [New red assertions](../../../../gates/test/ci-checks-contract.test.ts#L234) · [Fix red](red-fix-7.log)

The remaining parser refactors preserve meaning within their input domains. The lexer dispatches on distinct marker first characters. The count retains the unique matching line before the table, with duplicate and missing counts checked through ordinary Plants. The pipe scanner tracks parity over a consecutive run of escapes and starts at one with a required outer pipe, so its forward cursor reaches the text length exactly. An undefined job ID still fails the anchored backtick grammar after string conversion. The next-line record at `ci-checks-contract.ts:141` suppresses only the exact `ArrayDeclaration` replacement that inserts `Stryker was here` as leading prose. It cannot be a count or a row. It shifts the table start and each eligible count by the same amount, and the later-table scan still starts after the real header, delimiter and rows. The separately reported cursor-decrement timeout is retained as a timeout. [Parser checks](../../../../gates/lib/ci-checks-contract.ts#L138) · [Count control](../../../../gates/test/plants-job.test.ts#L238) · [Local probe scope](round-7-fixes.md)

The workflow comment pattern operates on the direct-name capture, whose dot expression excludes JS line terminators. It still consumes a comment through the end of that scalar. ASCII separators left before the matched separator are removed by the existing trim. The differential receipt has the exact current `registry.ts` source hash, 4,752 comparisons and both inventory checks. The two anchored shared-fixture path replacements remain independently distinguishable by suffix and prefix neighbors. [Workflow reader](../../../../gates/lib/registry.ts#L130) · [Direct-name capture](../../../../gates/lib/registry.ts#L149) · [Fixture selection](../../../../gates/lib/plant-runner.ts#L417)

The Plants fallback conditions distinguish all three missing inputs, the one-missing cases, and present unreadable inputs. The retained in-process `gates` project runs the real `run` entry for absent, regular, readable symlink, directory and dangling symlink overrides. Its deliberate bad shared contract verifies that a readable local override is chosen. The real subprocess controls remain in the selected integration suite. Both invalid suppression lines are gone. The typing cast preserves the matcher call, and the regex uses an exact two-space quantifier for the existing fixture indent. [Fallback tests](../../../../gates/test/plants-job.test.ts#L336) · [Actual input controls](../../../../gates/test/plants-job.test.ts#L375) · [Native controls](../../../../gates/test/integration/plants.test.ts#L602) · [Input reader](../../../../gates/bin/plants.ts#L653)

## Checks run

- Verified canonical receipt SHA-256 `7b7ea6e5364bdd22a3b588e903be602cd871af5463e834935c98e59994994b81`, exact tested head `d41e010d55047f411b56658635e81b4663466be1` and merged main `65bf0c8745488d16d20ea98db3139517128da598`. The base and fixes preserve 41, 9, 2, 3, 1, 3 and 2 assertions, the seven-file head is green, and the diff to the review head is evidence and task records. I checked the recorded assertion text and occurrence identities against the candidate. [Canonical replay](tdd-check.json) · [Phase scope](test-scope.txt)
- Checked the signed evidence for 790 Code lint files and 602 Test lint files with zero findings, the affected list of 331 cases, and 13 real registry Plants from the isolated registry-only selection. The old official ledger has 108 parser findings, 26 registry/path findings and eight Plants findings, including four reports for the two removed suppressions. The separate replacement probes cover the named controls with their original statuses and the old 67-mutant result retains its earlier source scope. [Correction evidence](round-7-fixes.md) · [Plants](plants.md) · [Earlier scoped Mutation](round-6-fixes.md)

## Earlier findings

Round 7 approved the optional-pipe duplicate-table correction. The current named parser cases and canonical replay preserve that result with the original malformed-row and prose controls. This approval covers the corrected source and local phase evidence. T011 retains the outstanding exact hosted checks. [Round 7](round-7.md) · [Prior landing review](../landing/round-2.md)
