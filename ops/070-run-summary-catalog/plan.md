# Implementation Plan — Merge-safe run-summary publication

## Approach

Have each writer publish its own Markdown file. The run summaries directory is the browseable inventory on GitHub and in a local checkout. Keep the existing catalog location as stable navigation to the directory, with existing links available for readers of that page. It is maintained independently of normal summary publication. The start page links to the directory. No generated shared index, custom Git merge configuration or GitHub CI trigger is required.

Leave the summary's existing name, content format, phase metrics, review links, JSON result and signed-commit entry point as they are. Apply the same change to the installed and source copies of the script. Existing PRs with a pre-migration summary commit retain their original evidence and land through their own branch-integration process.

## Files

- `.specify/extensions/story/scripts/summary.sh` and `tooling/speckit/extensions/story/scripts/summary.sh` publish one run per invocation.
- `knowledge/speckit-flows/runs/index.md` and `knowledge/speckit-flows/index.md` describe where to browse existing and new run records.
- `gates/test/integration/run-summary.test.ts` exercises both installed script paths in temporary repositories through the existing integration project.

## Test approach

Commit the integration test first. Set up a common Git base with the start page, catalog, one existing summary, a minimal mission and op with phase sources, and the actual story tooling. Run each summary writer through both a mission and an op publication from independent branches. Use Git to merge branches with new entries at the same insertion point in the old catalog, and pin the original assertion failure to that conflict. Exercise the normal signed command and the plain write command. Check the merged tree includes both generated files, resolves the review targets, retains the pre-existing summary and contains the signed commits with exactly one summary path each. Check the command's JSON and the run evidence on the resulting tree. Use the same test for red and green.

Run the canonical Phase 1 replay and the targeted checks for the diff. Confirm affected Plants selection and the normal exact-candidate required PR CI outcome in landing. The independent phase and landing reviews cover the scope, red witness and navigation.

## Constitution Check

Principles I–V remain outside the op's tooling scope. Principles VI and VII keep the work bound to #30 and the existing public package surface. Principle VIII applies to the script behavior and the real Git regression. No governance or required CI configuration change is needed.
