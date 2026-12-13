# Tasks — Submit the form-select default before the first render

## Phase 1: Submit the default during the insertion task

- [X] T001 [US1] Write the shared synchronous FormData probe and its in-process and strict-CSP built-browser assertions. Cover pre-render submit, reset and the native entry or omission for marked, first enabled, empty, missing and disabled selections, disabled controls and absent names. Show that the custom inner select has yet to render at the reads and preserve the rendered checks. Prerequisites none. Modify `packages/elements/test/scenarios/form-select-initial-submission.ts`, `packages/elements/test/form-select-initial-submission.test.ts` and `packages/elements/test/browser/form-select-initial-submission.test.ts`. Commit test-only and prove red on the missing form data.
- [X] T002 [US1] Set the select's pre-render form value using the existing light-DOM option rules. Preserve constructor safety, reset and first-render behavior. Prerequisite T001. Modify `packages/elements/src/ocelle-form-select.ts`. Run both focused suites with the tests unchanged.
- [X] T003 [US1] Document the corrected submission behavior. Prerequisite T002. Modify `packages/elements/CHANGELOG.md`.
- [X] T004 [US1] Verify the focused suites, applicable code and manifest checks, scoped Mutation and affected Plants. Record phase evidence and check off completed work. Prerequisites T002 and T003. Modify `ops/042-form-select-initial-value/tasks.md`. Place generated evidence in `ops/042-form-select-initial-value/reviews/phase-1/` through the story procedure.

The focused T004 checks are recorded. The full hosted Mutation and Plants gates and independent review remain required before merge. [Local mutation evidence](reviews/phase-1/mutation.md)
