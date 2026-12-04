# Implementation Plan: Scoped Visual workflow audit

## Scope and Constitution Check

Keep the change within the advisory Visual observer and its offline replay. The Visual gate, hosted workflow, evidence-reuse eligibility policy, package surface, existing control job definitions and release workflow are unchanged by this op. Use a test-only red commit and record a focused replay before changing the audit. Retain the verified Git and GitHub identities and the setup and recorder pins.

## Approach

1. Extend the existing offline replay in `gates/test/integration/evidence-reuse-observe.test.ts`. Alter the workflow Git object before constructing the appropriate base and merge commits. For the unrelated-job case, pin the same hosted inventory and assert that the audit succeeds on the changed tested tree and reaches the fixture's deliberate missing-runtime-artifact guard. Add workflow-audit-specific diagnostics assertions for changed Visual settings, inherited settings, an unaudited prerequisite, matching drift on common base and tested trees, and an ambiguous or missing Visual declaration. Keep the earlier inventory and provenance cases.
2. In `tooling/speckit/bin/evidence-reuse-observe.ts`, replace whole-blob equality with a deterministic fingerprint of an explicitly validated subset. Derive and document the expected fingerprint once from the already audited Git workflow object `6eb0ec30c806e0c7d578c70cbc8beff48e8af534`. Do the same validation for the exact common-base and tested-merge objects each time. Use the actual workflow blob as diagnostic metadata.
3. Cover the entire Visual job declaration and the workflow settings that can affect it, including pull-request invocation, permissions, environment, defaults and concurrency. The audited job has no prerequisites. Reject new dependencies until they are explicitly included in an audit. Use an unambiguous bounded extraction that validates the relevant mapping boundaries and fails closed on duplicate or unsupported structure. Existing registry line extraction alone does not provide that validation. Preserve meaningful step content and order. Reject aliases, merge behavior or other constructs where they could change the relevant effective values without changing the audit.
4. Distinguish the observed pull-request event from unrelated invocations. PR #121 adds `on.workflow_call` while keeping the Visual job body and pull-request trigger. Check that release entries and unrelated release jobs remain outside the scope wherever the Visual execution contract is unaffected. Recheck that no audited Visual setting depends on inputs introduced by those entries. Any release-driven change to the hosted job inventory remains subject to its existing inventory checks.
5. Update the Visual evidence reuse instructions in `tooling/speckit/README.md` to explain the scoped audit and when it needs re-audit.

## Verification

- Run the phase red proof and focused red/green replay with the pinned tools. Run `pnpm exec vitest run --project gates-integration gates/test/integration/evidence-reuse-observe.test.ts` and the existing Visual reuse policy tests. Run applicable unit, typecheck, code lint, test lint and affected Plants checks.
- During landing, compare the candidate's observer change with PR #121's whole-blob re-pin and its workflow additions. Preserve both the release edits and the scoped observer audit when resolving overlap after integration. Replay the observer against the actual integrated pull-request workflow structure. Keep the normal required CI run and the existing job inventory policy.
