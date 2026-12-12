# Verification for local affected Plants

The ordinary Linux CLI narrows known fixture changes to the proven gate families. It chooses the full list whenever the file origin or descriptor capability is uncertain. Existing hosted Plants selection remains unchanged. [Phase review](reviews/phase-1/round-4.md)

The first landing review found that SonarCloud rejected an implicit changed-path sort. The explicit comparison preserves ECMAScript UTF-16 order and the first fallback diagnostic. Independent review matched 144 comparator pairs and reran all three targeted CLI cases. The canonical replay preserved all eight original and three follow-up assertions across five green files on current main. [First review](reviews/landing/round-1.md) · [Follow-up review](reviews/landing/round-2.md) · [Integrated replay](reviews/phase-1/tdd-check.json)

The final published candidate requires green Sonar and the complete required CI suite. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/135/checks)

## Prior landing verification

The Git input tests distinguish a valid SHA-256 revision and a failed command that still prints plausible bytes. Comparing UTF-16 big-endian keys preserves the existing JavaScript order for changed paths, including duplicate paths and lone surrogates. The exact comparison agreed on 529 ordered pairs and 25 lists. All 85 focused tests and three selected CLI controls passed. Of 16 exact generated alternatives, nine failed TypeScript at the source and seven reached the named runtime assertions. [Phase review](reviews/phase-1/round-6.md) · [Landing review](reviews/landing/round-7.md)

The canonical replay at `5940ef60c4188904e322123b50d469cbb37bc170` ran against exact main `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97`. It reproduced all eight original and three follow-up assertions and passed all seven selected head files. [Canonical replay](reviews/phase-1/tdd-check.json)

One prior Manifest mutation step reported zero survivors before its job cap. A second Manifest shard was cancelled during Mutation and produced no verdict in that run. The required hosted checks and SonarCloud must pass on the final published candidate. [Completed Mutation step](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522493) · [Cancelled Mutation step](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522521)

## Replay against main after PR #149

[Phase review 7](reviews/phase-1/round-7.md) approved the [four-file resolution](reviews/phase-1/fix-1-resolution.md) against main `92203a6e`. The [cold replay](reviews/phase-1/tdd-check.json) reproduced eight original and three follow-up assertion identities and passed seven head files. The isolated Git process used a distinct bare copy of the repository. Its main commit matched GitHub before and after the replay.

Code lint checked 825 files, Test lint checked 631 and Typecheck passed. Six focused suites passed 442 tests. The local affected list selected all 335 Plants on the historical comparison. The ten Mutation selectors match the [prior passing run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47842603948). The [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/135/checks) track fresh required results and SonarCloud for the final candidate.
