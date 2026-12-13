# Phase 1 implementation evidence

## Red and green

- The tests-only red commit `88d484c9e62796c6af16aa4145f1548a279a8d47` recorded 24 assertion failures across the two declared suites. A direct run of the same selection showed “Folder Spec”, “Folder Plan” on both the tab and its shown panel, and “Folder Mine” in both segmented-choice variants. It also showed the exposed SVG image and its title after insertion and reassignment. Six existing Action Row button and link checks passed in the same red run.
- The final candidate passed the same 30 focused checks across four suites. The 24 new cases cover live name precedence, visible artwork, removal and reassignment with restored author visibility, selected tab-panel naming, keyboard changes and the original selection state. The build suite returned empty CSP, failed-request, unexpected-request, console and clipboard receipts. Short-label Axe checks include `label-content-name-mismatch` findings and incompletes, plus serious and critical violations.
- All 376 unchanged tests passed across the six source and built listbox, tabs and segmented-choice suites.
- A prior diagnostic run exposed a fixture build failure caused by a helper type mismatch. The built tests now surface a setup-reported failure before reaching their assertions. The amended red was replayed with that guard. The follow-up test commit removes an impossible typed-injection check while preserving the setup-report guard and every assertion.

## Package and tooling checks

- Typecheck passed. Test lint passed for 592 files, and the custom-elements manifest gate found no difference across 52 elements.
- Style lint passed for 89 files. The prefix gate passed for 889 files, and the story configuration copies match. Targeted lint passed for the built test after the type-aware lint correction. The repository-wide lint rerun was still in progress when this receipt was written.
- All three packages built. The CSP gate found no issue across 94 built files.
- The unchanged Action Row names are the existing #69 correction. This phase changes the three selection hosts and their private helper.

The affected Plants receipt records the portion completed locally. Independent phase replay and review follow the signed implementation. The final candidate still requires full hosted CI before merge.

## Mutation

The standard planner against the phase base selected two element-only shards. The first covers
`packages/elements/src/ocelle-option.ts`, `packages/elements/src/ocelle-segment.ts`,
`packages/elements/src/ocelle-tab.ts`, and `packages/elements/src/selection-icon-name.ts:1-30`.
The second covers `packages/elements/src/selection-icon-name.ts:31-60`.

A local standard file-scoped Mutation run selected the four changed source files. It still ran the full
elements baseline. Under shared load the run was stopped after about seven minutes following the standing
CI-first decision in op 022. Its actual result was exit 2 with “Stryker wrote no report (Stryker exited 143)”.
Local mutation adjudication remains incomplete. Both required hosted Mutation shards must pass on the final PR.

```text
$ node gates/bin/mutation.ts -- --base 7347079bdbc0b63a00d5e12ef9ea475ac934251d --files packages/elements/src/ocelle-option.ts,packages/elements/src/ocelle-segment.ts,packages/elements/src/ocelle-tab.ts,packages/elements/src/selection-icon-name.ts
mutation: could not run: Stryker wrote no report (Stryker exited 143); run pnpm test and check stryker.config.json
[ELIFECYCLE] Command failed with exit code 2.
```
