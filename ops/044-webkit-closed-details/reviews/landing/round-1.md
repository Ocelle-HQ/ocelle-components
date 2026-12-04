---
scope: landing
phase: landing
round: 1
verdict: approved
base: b8969c59182468be74687eb2b03e1aecba5a164a
head: 325d7dfcf10b6342bebb4a132f8ddc1a21cf80e7
tree: 7a9b195a5e32fd901ea9c358a510db590928b627
---

# Landing second opinion on PR #129

I reviewed the clean merge preview `ef7ecdbfe42e14f816901a81dfe26ac25f829bcc` of the PR head and the recorded main base. The resolved run index contains the exact union of the two parent indexes. The preview retains main's lockfile update and the op's source and test blobs. The integrated diff passes the whitespace check and Sign-off checked all 14 commits in the landing range. [PR #129](https://github.com/Ocelle-HQ/ocelle-components/pull/129)

## Findings

No blocking findings or notes.

## Verification

- Both entry points of the shared focus walker apply the disclosure filter. Open disclosures and closed panels with computed `visible` or `auto` use the normal rendered, disabled and inert checks. A hidden or unsupported panel exposes its first direct HTML summary and its eligible descendants. An authored panel sibling stays excluded even when it occurs before that summary. The existing composed walker, opaque host handling and dialog and drawer focus control remain in use. The production change reads existing DOM and CSSOM state without modifying policy, writing inline style, adding a request or changing ARIA or modal state. [Focus walker](../../../../packages/elements/src/focusable.ts#L123)
- All seven retained focused Chromium tests passed in an independent run using the matching package sources and fixtures. In a separate probe on the archived build, pinned Chromium `156.0.8078.4` reached both internal stops of a `display: contents` opaque host in the first direct summary with trusted Tab and Shift+Tab. It skipped a preceding panel link, a later summary and a hidden opaque sibling in both overlays. Each probe kept one open modal, retained the exact strict-CSP response policy and recorded clean request, CSP and console diagnostics. The tested bundle matched SHA-256 `d28bdeddd45973b027dd10680ef6c1390937629e7b57f01ff7fd15ef88dbcd0c`. [Strict-CSP fixture](../../../../packages/elements/test/browser/serve.ts#L40)
- I checked the retained raw rows against their expected observations. The official Linux Playwright WebKit 17.4 floor, revision 1992, passed all 64 corrected rows. The shipped baseline passed 58. The floor reported no support for `::details-content`. Built Chromium passed all 16 rows, including the rendered and hit-tested `visible` and `auto` panels and the native hidden and open controls in both themes. The prior bundle failed the four `auto` rows. The phase had 127 focused successes. [Phase approval](../phase-1/round-3.md) · [Browser verification](../../verification.md#review-round-2--painted-panels-using-auto)
- The post-fold replay passed. The three signed test-only commits recorded three original failures and two failures for each fix. The final tests reproduce those assertions on their corresponding bases and the corrected head exits 0. The retained test file matches the last red commit byte-for-byte. The archived Stryker source matches the integrated blob `3a91b0a1848a4bd36e7cf4d64e5ae7b02778484f` and reports 20 killed, 12 compile errors and zero survivors, uncovered mutants or timeouts. The affected Plants list selected 21 of 326 without judging them. [Post-fold replay](../phase-1/tdd-check.json) · [Mutation verification](../../verification.md#review-round-2--painted-panels-using-auto) · [Plants selection](../phase-1/plants.md)

## Hosted verification

The hosted check rollup had no results for the initial PR head at review time. The published integrated candidate still requires all hosted checks, including Mutation, full Plants, Visual, Accessibility and Content security. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/129/checks)
