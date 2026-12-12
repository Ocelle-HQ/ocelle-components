# T009 ownership and title integration correction

The initial focused diagnostic at `d7c1a800a2152f875db254d6d6f242f9f1fefeb9` passed 17 source cases and reached two source assertion failures. It passed all 21 selected built cases. The source title-as-name fixture's SVG supplied the accessible name before the tooltip owned the trigger, so that fixture did not isolate native title naming. The other source failure reached the blocked slot event and then found the old managed span already gone. The built transfer initially checked the final relationship without taking the old managed node into account before disconnect.

The signed tests-only commit `54469e8dd2b6eafdda464609a65c02f4f2b7b625` uses the same title-only shape as the built fixture for the source title-as-name case. The explicit-name cases still use a titled SVG. The built transfer cases also require the old node to remain until the deliberate late cleanup, and confirm it is absent afterward. A source control now removes the actual managed button span and verifies restoration of the same object and ordered author references. All 34 historical assertion texts and occurrence positions remain intact. [Historical phase red](red-phase.log)

At that tests-only commit, using pinned Chromium in the normal projects with one worker, the late-cleanup assertions failed in both harnesses. The source case passed six other selected controls, including title-only naming, exact-span repair, native author ID and span repair, cross-tree refresh and anchor return. The built run passed the ordinary transfer and failed at the strengthened pre-disconnect observation, with an empty managed list instead of the exact retained node. The failures were assertions after native setup completed.

The source correction at `4f413bc26c7b58fed75c4ac112768da98fc739ec` keeps slot delivery, readiness and ordinary tooltip updates as the button ownership refresh paths. A child-list observation repairs an absent managed button span. The native trigger's existing authored ID and span observer behavior is preserved. The scoped TypeScript check includes the repository's Vitest configuration so the normal Playwright provider types are available. The checks used the pinned toolchain and private frozen offline dependencies on this checkout.

| Check on the source correction | Result |
| --- | --- |
| Source ownership, upgrade and reciprocal entries, plus legacy native ARIA and span repair | 22 passed in five files |
| Strict-CSP built ownership and compiled entry orders, plus legacy native ARIA and span repair | 23 passed in one file |
| Scoped TypeScript 6.0.3 | Zero diagnostics in the three changed files, the Vitest configuration and their imports |
| Scoped Code lint and Test lint | Both passed with zero errors or warnings |

The phase-wide canonical replay, Mutation, affected Plants and independent phase review remain due. This record covers the bounded correction checks and the actual pre-product assertion failures.

## Exact stale-owner refresh

The signed tests-only return `92aedf2dff6cac88dad85f0963d5a64ff27d9701` extends the reached cross-root refresh in both existing ownership cases. Each checks the exact old tooltip object in its original authored root, still connected and with no managed description. The preceding assertions retain the current trigger's author references and native accessibility state. Both cases passed in the source and compiled strict-CSP projects on pinned Chromium. Changing only the root and slot predicate at `ocelle-tooltip.ts:426` admitted the stale old owner and failed that exact managed-description assertion in both cases. The original source was restored. The paired native receipt SHA-256 is `f124eabb415b58858a2a1fbf36abafd5bde684bbc023112c1332409a677466d6`.

The full canonical replay passed at `369b0bb6ac89540c98cb0e56c5b22459997516fc`. It recovered all 34 phase and two fix-one assertion identities in their historical inputs and passed all nine current files. On the signed receipt `1c109b11707efeb5555aa034b0f9e2869a9841ed`, Code lint passed for ten changed TypeScript files, Test lint passed for seven, and repository Typecheck passed. The affected Plants run completed 16 cases. Five container Visual cases, the stock Mutation judgment, and the independent phase review remain due. [Canonical replay](tdd-check.json) · [Affected Plants](plants.md)
