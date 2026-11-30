---
phase: 3
round: 1
verdict: approved
base: 1c57ea49e366c701ea7f1e72d8c44c4ce143b26d
head: 828af9d81e2294ca19ea854c79b21f6e4545c549
tdd_check: pass
---

# Phase 3 review, round 1

## Findings

No blocking findings. One note.

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R1-01 | note | `specs/036-anchored-popover/reviews/phase-3/pilot-controls.md` | The first successful live Visual control has audited runtime evidence. A successor that adds the Phase 3 receipts or closes the task checkboxes changes paths outside the observer's supported review records. The checkpoint records the unavailable second control. | Record the closeout observation or its specific unavailability reason before landing. |

The signed evidence checkpoint `f549fb7f1d4a5140dc7c703e18090fe9e8331828` is a direct child of the tested head. Its nine changed files are eight Phase 3 evidence records and the T026 and T028 task checkboxes. All T017–T028 work is present and complete. I bound this verdict to the exact feature head from the replay and live gates. [Checkpoint diff](https://github.com/Ocelle-HQ/ocelle-components/compare/828af9d81e2294ca19ea854c79b21f6e4545c549...f549fb7f1d4a5140dc7c703e18090fe9e8331828)

## Test quality

The canonical replay preserved seven assertion failures at red commit `05c793e9e7657fa04104cafc614f9c4c311eea2b` and on the Phase 3 base with the final tests. Four failed on the missing exact built Storybook IDs, two on the missing shared host exports, and one on the missing external host and stylesheet. The base exited 1 and the head exited 0 with no replay problems. I compared the checkpoint's four replay records with the records emitted by the exact job. [Canonical replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472595279/job/142038168843)

The shared external host and stylesheet serve all four built variants and the separate packaged strict-CSP fixture. The tests check exclusive native pressed state, close and reopen behavior, keyboard and pointer activation, forced-colors focus visibility and contrast, and the fictional Sign out callback. The exact accessible-name assertions now include the visible initials. The built Profile cases independently verify one callback for keyboard and one for pointer activation, with no additional callback after dismissal. The red assertions remain in place. The four deferred files update existing aggregate counts and the focused replay retains the browser and build behavior. [Built Storybook tests](https://github.com/Ocelle-HQ/ocelle-components/blob/828af9d81e2294ca19ea854c79b21f6e4545c549/storybook/test/integration/anchored-popover.test.ts) · [Packaged strict-CSP test](https://github.com/Ocelle-HQ/ocelle-components/blob/828af9d81e2294ca19ea854c79b21f6e4545c549/packages/elements/test/browser/anchored-popover-stories.test.ts) · [Retained host tests](https://github.com/Ocelle-HQ/ocelle-components/blob/828af9d81e2294ca19ea854c79b21f6e4545c549/storybook/test/unit/browser/anchored-popover.test.ts)

The host preflight verified ordinary test discovery and the retained owner. Unsharded ordinary Phase 3 Mutation exercised 47 changed-host mutants with zero survivors, 12 compile errors, zero timeouts, and zero equivalence records. All 16 required live Mutation shards passed with 473 mutants and zero survivors. The wider run reported two timeout diagnostics, 193 compile errors and three zero-mutant entries. I checked the pre-existing equivalence record on component lines 278–279. An empty value and the generated invalid declaration both clear the CSSOM rule. The mixed advisory comparison matched all 73 mutant identities and outcomes. The required verdict came from the ordinary gate. [Exact phase Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46474017506/job/142043198602) · [Live Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142078801785) · [Equivalence record](https://github.com/Ocelle-HQ/ocelle-components/blob/828af9d81e2294ca19ea854c79b21f6e4545c549/packages/elements/src/ocelle-anchored-popover.ts#L278) · [Advisory comparator](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455911665/job/142023861571)

## Checks run

- All 19 required checks passed on live PR #108 run 46472373608, attempt 1. Its tested merge `ebf604fadc775ab83ea24b22faf3a8441e5eb88b` has audited base `e7658048a82d24714f8e395d814a396d2db9e0d2` and reviewed head `828af9d81e2294ca19ea854c79b21f6e4545c549` as ordered parents. The merge and reviewed head have the same tree. The successful gates include typecheck, code/style/test lint, CSP, prefix, story config copies, install and pins, sign-off, contrast, brand rules, manifest, Storybook build, sandbox paths, Unit, Mutation, Plants, Visual and Accessibility. [Live required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608) · [Gate-by-gate record](https://github.com/Ocelle-HQ/ocelle-components/blob/f549fb7f1d4a5140dc7c703e18090fe9e8331828/specs/036-anchored-popover/reviews/phase-3/pilot-controls.md)
- Unit passed 12,613 tests in 384 files across six shards. I verified each deferred `gates-integration` file in the live plan and successful shard artifact returned for the exact tested merge. [Unit aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142053912818) · [Plan binding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46473006763/job/142039611016) · [Deferred file results](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46477276630/job/142054706300)

| Deferred file | Shard | Artifact | Passed tests | Required companion check |
| --- | ---: | ---: | ---: | --- |
| `gates/test/integration/visual-findings.test.ts` | 0 | 15404138905 | 1 | Visual regression |
| `gates/test/integration/visual.test.ts` | 1 | 15405766072 | 1 | Visual regression |
| `gates/test/integration/visual-capture.test.ts` | 2 | 15405297462 | 4 | Visual regression |
| `gates/test/integration/axe.test.ts` | 3 | 15403779750 | 4 | Accessibility |

- Visual matched 804 captures with Docker and Podman. Accessibility ran 804 story-theme combinations with zero serious or critical findings. The seeded negative Axe fixture produced the two expected button-name findings. The exact live scoped capture used both pinned engines and produced byte-identical results for all eight tracked PNGs. I verified the PR marker, exact checkout, PNG digests and Git blobs. [Visual regression](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373964) · [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374467) · [Seeded Axe proof](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46450932474/job/141960964133) · [Live capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472422477) · [PNG verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46473006763/job/142039610347)
- The exact affected Plant selector used the Phase 3 base and exited 0. Its 11 selected entries match the committed record. Required live Plants consumed all 77 shard artifacts and judged all 326 Plants as expected, including the token-change Plant. [Affected selection](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46474017506/job/142043198602) · [Plants verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142052060375)

## Earlier findings

This is the first recorded review round. During independent review, the built Profile cases were extended to cover a real pointer Sign out activation. Both pointer and keyboard assertions now pass through the published Storybook fixture. [Built Profile interactions](https://github.com/Ocelle-HQ/ocelle-components/blob/828af9d81e2294ca19ea854c79b21f6e4545c549/storybook/test/integration/anchored-popover.test.ts#L141)
