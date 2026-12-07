---
analyzed_at: 2026-11-30T19:38:11Z
head: cf67ce87671ffe2c630e4c06cbb094887e3f6f10
critical: 0
high: 0
medium: 2
low: 1
coverage: 100
---

## Specification Analysis Report

Reviewed the approved specification, plan, supporting contracts and verification instructions, tasks, and constitution on the recorded head. The two phases cover all eight functional requirements and all five buildable success criteria.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | MEDIUM | tasks.md lines 18–19, plan.md lines 31 and 39, quickstart.md item 3 | T007 assigns ordinary Mutation coverage for title and description precedence and focused unread updates. Its summary can be read as one generic precedence case, while the plan distinguishes title as eligible description, title already used as name, and no effective description. T008 names the browser proof but cannot supply ordinary Mutation coverage. | In the T007 assignment, name the host-reference, supporting-text, eligible title, title-used-as-name and no-description cases. Keep before, during and after unread assertions in the ordinary elements suite, including clearing and preserving the effective description where present. |
| U2 | Underspecification | MEDIUM | tasks.md lines 17 and 23, plan.md line 53, tooling/speckit/README.md under Focused phase verification and complete CI | T006 names the three behavioral consumers and allows eligible aggregate maintenance to run in required CI. T012 leaves the measured aggregate paths to the capture owner. Storybook build and Plant repository integration assertions cannot use the same deferral as eligible Visual and Axe count-only assertions. | When the measured updates identify the touched suites, keep Storybook build and Plant repository checks local. Declare an eligible count-only file by its exact `ci-only <path>` entry if deferring it. Bind each deferral to the required Unit inventory and passing shard plus the applicable standalone gate on the exact tested revision. |
| I1 | Assignment precision | LOW | tasks.md lines 11, 19 and 28, plan.md line 40 | The parallel packaged tasks refer to an existing fixture without spelling out its path. The plan resolves the reference and makes ownership disjoint. | Assign T003 or T008 the existing `packages/elements/test/browser/fixtures/action-row.html` explicitly when a fixture edit is needed. Keep shared test helpers outside the parallel returns unless the integration owner assigns them. |

### Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T001–T005 | Legacy button and link computed names, decorative exposure, focused red, replay and ordinary Mutation. |
| FR-002 | Yes | T002–T005, T007–T008, T010, T013 | Existing precedence, move and clear behavior, tooltip fallback and other layout and activation compatibility. |
| FR-003 | Yes | T007–T010, T013 | One active native link, whole-row delivery, availability, invalid destination, modifiers and cancellation. |
| FR-004 | Yes | T007–T010, T012–T013 | Title, metadata and end text, logical alignment, wrapped geometry and isolated stories. |
| FR-005 | Yes | T007–T010, T012–T013 | Current semantics, title emphasis and inline-start rule, including hover. |
| FR-006 | Yes | T007–T010, T012–T013 | Localized unread text, independent state, effective description preservation and focus. |
| FR-007 | Yes | T008, T010, T012–T013 | Real focus and hover, both themes, forced colors, separators and effective token minimum on both axes. |
| FR-008 | Yes | T008–T009, T012–T013 | Packaged policy, built index and real iframe interaction, four states and pinned dual-theme captures. |
| SC-001 | Yes | T002–T005 | Separate name and image observations, explicit names and descriptions, and short-label Axe checks. |
| SC-002 | Yes | T007–T010, T013 | One tab stop and activation through Enter and trusted pointer, plus the unavailable case. |
| SC-003 | Yes | T007–T010, T012–T013 | Current and unread in isolation and together with a kept host or native description on focused updates. |
| SC-004 | Yes | T008, T010, T013 | Effective hit geometry and edge input, 320 CSS pixels, 200% text, minimum in both axes and LTR/RTL. |
| SC-005 | Yes | T008–T009, T012–T013 | Fictional records, four built state IDs, policy and required Axe/Visual evidence. |

### Constitution and verification

No constitution conflicts. T011 binds the additive public contract to the manifest, package docs, changelog and exact preflighted manifest Plants. T004 and T010 require a signed tests-only red before implementation, including the real named failure and exact replay. T005 and T013 retain ordinary changed-source Mutation, affected Plants, independent review and all required gates. The existing `elements` mutation selection includes the ordinary action-row suite, while the packaged and built browser projects provide separate verification.

The existing Action Row CSF title gives the `elements-ocelle-action-row--` prefix. The four exact planned suffixes match T012 and supply eight distinct new light and dark files. T009 owns the new built consumer, and T006 keeps the CSF out of the tests-only red using the exact implementation-story directive. The existing no-export Plant overlay is tracked at the stated path. T012 owns the measured inventory and eight images, while T011 owns manifest snapshots and documentation.

Within Phase 1 the ordinary and packaged paths are disjoint. Within Phase 2 the ordinary, packaged and Storybook consumers are disjoint. Both groups follow a clean pin and an integrated tests-only red. The two phases reuse paths sequentially after the first fold. No tasks are unmapped, including T001 and T006 for phase evidence and T011 for the public contract.

### Metrics

- Requirements and buildable success criteria: 13
- Tasks: 13
- Coverage: 13 of 13 (100%)
- Wording ambiguity findings: 0
- Duplication findings: 0
- Critical findings: 0
- High findings: 0
- Medium findings: 2
- Low findings: 1

### Next actions

Proceed through `/ocelle-run` with Phase 1 after the tasks gate. Carry the explicit fixture assignment into the first parallel handoff. Carry the description matrix and exact local or CI-only paths into Phase 2 without changing the approved scope.
