# Plan — Record the current Mutation shard limits

## Record and comment

- Append a dated note adjacent to R-08's original sharded CI steps in `specs/001-repository-foundation/research.md`. Preserve those steps, the uniform ten-minute historical wording and the original 8:01 and 9:49 measurement records. Link op 015's 2026-11-15 decision and mission 010 operator rounds 6 and 8 on 2026-11-18. Confirm 45/10 at `ce1d9c72b7f9e028565e61684465cf8df448ac1d`, 75/10 at `33523659339177084f9756b0e59f60c8c69e65ca` and the current 75/10 expression on the pinned base. Use FR-013, SC-005, the CI checks contract and the existing `gates/README.md` as cross-checks. The 45 minutes in `stryker.elements.config.json` describe Stryker's current initial-test deadline within a job. The hosted job limit and each mutant's timeout are different controls.
- Extend the existing ordinary Mutation comment above `mutation-plan` in `.github/workflows/ci.yml`. Trace `contains(matrix.shard.files, 'packages/elements/src/')` to the per-path `elementSource(path)` prefix check in `gates/bin/mutation.ts` and the comma-joined entries from `gates/lib/mutation/shards.ts`. Describe why an element path cannot receive ten minutes under the current expression and how an overmatch can receive 75. Keep the edit outside the slices pinned by `gates/test/ci-workflow.test.ts` and outside any step's scalar or shell body.

## Evidence

- Pin the phase before editing with `.specify/extensions/story/scripts/base.sh 1`. Record the base and candidate workflow blob IDs and inspect `git diff --unified=0 <base> <candidate> -- .github/workflows/ci.yml`. Every deletion and addition must be an ordinary `#` line within the specific existing header, and that header must still follow the completed `test-lint` step and precede `mutation-plan`. This exact diff establishes equality of executable YAML, including embedded shell lines. A direct parsed-workflow comparison may corroborate it using existing tools. Repeat against the exact integration base at landing.
- Run `pnpm exec vitest run --project gates gates/test/ci-workflow.test.ts` and the applicable affected Plants control against the pinned base. Record exact commands, revisions, exits and results. Because the op changes no mutable source, a zero-shard Mutation plan is expected and the normal required hosted path still applies.
- The amended prose and ordinary YAML comment have identical executable behavior to the base. Record that reason and the supporting diff in `reviews/phase-1/tdd-exempt.md`. The repository story runner reports `exempt` through `tdd-check.sh 1`, and independent review verifies the reason and checks. [Spec Kit evidence procedure](../../tooling/speckit/README.md#the-loop-for-one-phase)

## Constitution Check

- **VIII.** The evidence-only phase qualifies for the no-behavior exemption. Existing regression assertions and exact change boundaries provide the verification.
- **VII.** The op adds no public package surface and has semver none.
- Review an integrated successor of the workflow if PR #127 or #121 lands first. Preserve the diagnostic, advisory and release changes belonging to those reviews.
