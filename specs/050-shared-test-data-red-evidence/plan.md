# Implementation Plan: Attribute red evidence from shared test data

**Branch**: `codex/111-shared-red-evidence` | **Date** 2026-12-04 | [Specification](spec.md)

## Summary

Keep the existing direct red-evidence path. Add opt-in causal replay for narrowly named shared fixture data. Run the exact red tests again on an isolated snapshot differing only in declared data. Require the exact failing cases to complete and pass before treating any otherwise ineligible assertion as red evidence.

## Technical Context

- Node 26.13.0, pnpm 12.16.1, TypeScript, Vitest 5.0.5 and Git object/worktree plumbing.
- `gates/bin/story-evidence.ts` owns selection, runner inputs, snapshots and replay. `gates/lib/test-evidence.ts` owns test identities and classification. Keep scripts as the command entry points.
- `test-scope.txt`, `red-commits`, and the focused logs are the existing per-phase records. Existing phases without a causal declaration follow their current route.

## Constitution Check

- Approved triage 050 is linked. No package API, release, gate policy or test-only scope change.
- A declaration only requests a comparison. It cannot grant an exemption or turn setup errors, missing tests or unrelated failures into red evidence.
- Use tests-only red commits and prove each phase before independent review. The phase fold and base/head replay remain mandatory. No exception is proposed.

## Project Structure

- `gates/bin/story-evidence.ts` accepts per-label declarations, resolves tracked test data and constructs a detached, verified comparison using existing replay machinery where possible.
- `gates/lib/test-evidence.ts` classifies the existing direct evidence and uses validated causal observations only for the otherwise unsupported assertions.
- `gates/test/test-evidence.test.ts` covers attribution and negative controls. `gates/test/integration/test-workflow-evidence.test.ts` covers Git snapshots, process errors, exact cases, red/base/head, and fold round trips.
- The focused replay documentation in `tooling/speckit/README.md` records the opt-in syntax and independent verification procedure.

## Design

### Phase 1 — Prove red assertions from shared input

1. Add an exact declaration for a red label in the existing phase test-scope file. It names one or more tracked existing shared data files under a test fixture directory, paired with explicit runnable-file scope wherever ordinary discovery would omit them. The declaration is additional to the existing test-only check and selector, and never authorizes other changed files, wildcards, absolute paths or traversal. Validate against the named red commit's actual regular non-executable fixture blob changes and parent, reject unknown labels, duplicate or unmodified paths, and reject runnable tests, scripts, setup files, symlinks or mode changes as data. Start with declarative JSON, YAML and plain-text fixture data.
2. Keep the candidate's exact tree, selection and runner settings. Run the same inventory in two isolated snapshots. Construct the control from the candidate by restoring just the declared data blob set from the intended comparator revision. Verify the applied path set and old/new blob IDs using Git's literal repository-relative paths. Neither snapshot may modify the feature branch, index or tracked files in the orchestrator worktree. A comparison cannot proceed if a declared blob cannot be verified or restoring it changes discovery or imports.
3. Reuse the current classifier's direct-change path. For each otherwise uncredited failing assertion, require a located candidate assertion, a unique and identically located runnable case in an exact control inventory, and completed passing control status for that case. Neither arm may have setup, run, file or worker errors. Accept an identified direct-change failure in the control only if it matches an already independently credited candidate direct assertion. Reject any other unexpected, coincident or still-failing candidate or control failure. Record the changed data as a set; the comparison does not infer a separate causal claim for each file.
4. Record the source revision, comparator revision, tested tree identities or deterministic digests, exact selected cases, declared paths and old/new blob IDs, and both outcomes. Run causal checks without the existing cache unless it is extended to bind the complete two-arm input and validated evidence. The plain direct path keeps its existing cache semantics.

### Phase 2 — Replay and fold the proof

1. Make review replay rederive declarations and proven cases from each recorded red commit and its actual parent. Preserve the final test overlay on the base, scaffold and fix bases. When causal attribution is needed on these replays, compare to an independently reconstructed control that differs only in the declared data, restored from the effective tested base for that replay. Never copy a success verdict from an earlier log. Require matching assertion identity and existing head-green proof.
2. Keep declarations keyed by red label and paths, with no user-entered raw SHA. The fold already keeps red commits and their parents and remaps evidence SHA references. Recompute snapshot identities and blob proof after remapping. Keep direct historical evidence and previously valid phase folders readable.
3. Test a release-like mixed example using existing fixture types and unchanged assertions in both a changed runnable file and an unchanged runnable file. Also test a data-only example and a mixed negative where changing unrelated runnable code could otherwise mask the failure.

## Verification

- Use classifier tests for successful completed controls, wrong identity, same failing assertion, unrelated direct vs uncredited failures, bad status, errors, incomplete inventory, skipped controls and malformed declaration.
- Create a real focused integration fixture with a test-only old/new data change, an unchanged runnable assertion and an independent implemented tree. Show the previous gate fails attribution, then exercise the normal commands for phase red, base and head. Check the actual proof and exit codes. Repeat with mixed and data-only commits.
- Generate a fold using the existing script. Require passing replay on the remapped branch and a negative result if scoped data, expected case identity, or a revision is replaced. Run the standard checks, affected Plants, and required hosted CI.

## Complexity Tracking

No exceptions.
