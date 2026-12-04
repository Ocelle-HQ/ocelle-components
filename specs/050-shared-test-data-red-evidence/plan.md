# Implementation Plan: Attribute red evidence from shared test data

**Branch**: `codex/111-shared-red-evidence` | **Date** 2026-12-04 | [Specification](spec.md)

## Summary

Keep the existing direct red-evidence path. Add opt-in causal replay for narrowly named shared fixture data. Run the exact red tests again on an isolated snapshot differing only in declared data. Require the exact failing cases to complete and pass before treating any otherwise ineligible assertion as red evidence.

## Technical Context

- Node 26.13.0, pnpm 12.16.1, TypeScript, Vitest 5.0.5 and Git object/worktree plumbing.
- `gates/bin/story-evidence.ts` owns runner inputs, snapshots and replay. `gates/lib/story-selection.ts` selects runnable files and cases, and `gates/lib/test-evidence.ts` owns test identities and classification. Keep scripts as the command entry points.
- `test-scope.txt`, `red-commits`, and the focused logs are the existing per-phase records. Existing phases without a causal declaration follow their current route.

## Constitution Check

- Approved triage 050 is linked. No package API, release, gate policy or test-only scope change.
- A declaration only requests a comparison. It cannot grant an exemption or turn setup errors, missing tests or unrelated failures into red evidence.
- Use tests-only red commits and prove each phase before independent review. The phase fold and base/head replay remain mandatory. No exception is proposed.

## Project Structure

- `gates/bin/story-evidence.ts` reads declarations and selection from the appropriate revision, resolves tracked test data, constructs and verifies detached snapshots, and collects assertion sources in the worker.
- `gates/lib/story-selection.ts` resolves exact causal consumers in every applicable mode and keeps actual changed tests distinct from unchanged selected consumers.
- `gates/lib/test-evidence.ts` classifies the existing direct evidence and uses validated causal observations only for the otherwise unsupported assertions.
- The retained `gates` project owns in-process mutation witnesses. Use `gates/test/story-selection.test.ts` for discovery and scope validation, `gates/test/story-phase.test.ts` for checkpoint and replay verdicts, `gates/test/story-replay.test.ts` for comparison orchestration and snapshot evidence, and `gates/test/test-evidence.test.ts` for attribution and negative controls.
- `gates/test/integration/test-workflow-evidence.test.ts` covers real Git snapshots, process errors, exact cases, red/base/head, and fold round trips independently of the in-process tests.
- The focused replay documentation in `tooling/speckit/README.md` records the opt-in syntax and independent verification procedure.

## Design

### Phase 1 — Prove red assertions from shared input

1. Add an exact declaration for a red label to the existing phase `test-scope.txt`. The audited initial data set is exactly `gates/test/fixtures/registry/ci.yml` and `gates/test/fixtures/registry/gates.json`, which the registry and plants tests read as input. Reject paths outside the set before preparing either causal replay. In particular, reject fixture manifests, package-manager settings, and loader or runner configuration. Require each declared path to be an actually modified existing regular non-executable Git blob in the named tests-only red commit and its parent. Reject unsupported or unknown labels, duplicate or unmodified paths, and wildcards, absolute paths, traversal, symlinks or mode changes. Read the declaration and the complete applicable runnable scope from the tracked scope file in the red commit, including at the initial checkpoint. An uncommitted scope edit cannot supply a causal declaration or change its selection.
2. Derive the expected file selection from actual changed runnable tests, exact declared consumer paths, and replayed cases where applicable. For a validated causal request, `selectStoryTests` may use exact consumers or previously proven cases with an empty changed-runnable set in red, base, scaffold, fix and head. Require every declared consumer to resolve in discovery before either arm runs tests, and reconcile both arms against the expected project and file set and matching case inventory. A mixed run with an undiscovered declared consumer is ineligible even when its remaining files match between arms. Keep `changedTests` and changed hunks factual and independent of causal selection. Keep ordinary direct selection unchanged.
3. Hold the candidate's tree, selection and runner settings fixed. Construct the control in a separate isolated snapshot by restoring just the declared data blob set from the intended comparator revision. Verify the applied path set, regular-file modes, and old/new blob identities with literal repository-relative paths. After setup in both snapshots and immediately before execution, verify the effective tracked path, mode and content state against the intended trees and against each other. Include tracked overlays and intended deletions. Permit normal untracked generated setup output. Reject a tracked edit, unexpected file mode, mismatch in a restored fixture, or any other tracked difference outside the declared set. Keep branch, index and tracked worktree changes confined to the isolated replay worktrees.
4. Collect the actual assertion source for selected unchanged consumers and recorded assertion files and helpers in both arms and head verification. Reading a source cannot authorize direct attribution. Reuse the current direct-change classifier. For each otherwise uncredited failing assertion, require a located candidate assertion, a unique matching runnable case and source in the control, and completed passing control status for that case. Neither arm may have setup, run, file or worker errors. A direct-change failure in the control may remain only if it matches an independently credited direct assertion in the candidate. Reject any other unexpected, coincident or still-failing candidate or control failure. The causal claim covers the declared set of files together.
5. Record the source and comparator revisions, the declarations and effective selection, tested tree identities or deterministic digests, exact selected project/file/case identities, verification of the effective post-setup tracked state, the declared paths and old/new blob IDs, and both outcomes. Run causal checks without the existing cache unless it is extended to bind and validate the complete two-arm input. Keep the plain direct-path cache semantics.

### Phase 2 — Replay and fold the proof

1. Make review replay rederive each historical declaration and its effective runnable selection from the recorded red tree, using the actual parent for the comparator and the same discovery rules. Keep final head scope separate. It can add relevant coverage but cannot remove historically proven cases or replace their consumers. Re-run the original comparison, check the recorded selection and assertion identities, and reject a changed historical inventory. Never copy a success verdict from an earlier log.
2. Preserve the final test overlay on the base, scaffold and fix bases. For final causal replay bind each assertion to its proven fixture path set and changed blob IDs, in addition to its assertion identity. Verify that the overlay and final head contain the original changed blobs for every phase checked at landing. When reconstructing a control, verify the old blob set against the recorded comparator. Fail on an absent or mismatched data blob even when the assertion key is unchanged or a later phase in the same PR recorded a valid red checkpoint for a replacement. Require a completed passing result for each proven case on head. To change an expectation intentionally, first land the original PR with its fixture proof intact. Start a separate PR based on that landed version and independently record, replay and review its own red checkpoint for the new data.
3. Keep declarations keyed by red label and paths, with no user-entered raw SHA. The fold keeps red commits and their parents and remaps evidence references. Recompute both tracked snapshots, selection and blob proof from their new revisions. Keep direct historical evidence and previously valid phase folders readable.
4. Test a release-like mixed example using the audited paths and unchanged assertions in both a changed runnable file and an unchanged runnable file. Test a data-only example and a mixed negative where changing unrelated runnable code could otherwise mask the failure.

## Verification

- In the retained `gates` project assert observable recording, selection and verdict behavior from the real selector, phase runner, replay orchestration and classifier using their existing tool adapters. Cover valid evidence, omitted or extra changed paths, mismatched old/new blobs, an undiscovered declared consumer, interrupted or incomplete arms, missing unchanged-case source, wrong identity, same failing assertion, unrelated direct and uncredited failures, setup errors, skipped controls, and malformed declarations. Exercise the changed source with the standard mutation gate.
- Use real discovery and the normal phase red and base/head commands in an isolated integration checkout with a test-only old/new data change, an unchanged assertion, and an independent implemented tree. Show the previous gate fails attribution. Prove the exact successful data-only run without a changed runnable file, a mixed run, a mixed missing-consumer rejection, and a silent replacement of a causal fixture with an unchanged assertion key. Assert both recorded proof and exit codes. Exercise the real rejected fixture `package.json` and `pnpm-workspace.yaml` paths and setup changing tracked non-data input or a restored fixture. Assert that the invalid paths never reach the runner and that tainted setup cannot produce successful evidence.
- Exercise two phases on one feature branch. Prove and record the first change from fixture A to B, then independently record and verify a later change from B to C at the same assertion with its own phase and implementation. Replay both phases at the common final head containing C, as landing does. The later phase can pass on its own. The earlier phase must fail with a fixture identity mismatch, so the all-phase landing replay cannot pass. On a separate feature branch based on the landed B tree, prove B to C with a fresh feature record and verify that its own red and green replays pass.
- Use an attached feature-branch fold fixture with tracked phase records and an unkept commit before the red parent. Run the real fold, assert that both the red and parent SHAs changed with their respective trees intact, and check that `red-commits` and `history-map.txt` identify both new revisions correctly. Require independently recomputed passing red/green proof on the remapped history. A subsequent scope edit cannot replace the original selection. An obsolete pre-fold red reference, altered scoped data, or changed expected case identity cannot produce a passing proof.
- Run the standard checks, affected Plants, and required hosted CI.

## Complexity Tracking

No exceptions.
