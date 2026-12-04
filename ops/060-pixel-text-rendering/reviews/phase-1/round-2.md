---
phase: 1
round: 2
verdict: changes_requested
base: 9ce84b48acf6a51aec53f4437cb64c7e022961e0
head: 2929b6278ac993f661e41eb03a91d0de9fcab906
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R2-01 | blocking | `ops/060-pixel-text-rendering/tasks.md:10` | T006 includes full required hosted evidence for the corrected candidate. PR #130 is a draft and CI run `47268969051` for executable head `5e83fe2536d78cddadad969b9bfed42f68bddb3c` is still in progress. | Attach the completed required results for the exact integrated candidate, bring the replay summary up to date and complete T006 when the evidence qualifies. [Current hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47268969051) |

## Test quality

The original signed tests-only commit `779bcff1525e1b50eefb5c9cfb968830f103e292` retains all four preflight assertions. They fail on the original checkpoint, the final tests on the phase base and the final tests on the neutral scaffold. They cover real RGB and LCD-disabled grayscale, refusal before product execution, partial hosted receipts and a missing Chromium override. The later pinned-font mismatch case extends the original tests without editing their assertions. Canonical replay passes on `5e83fe2536d78cddadad969b9bfed42f68bddb3c` across all 15 scoped files, including the direct command contract. The diff from that head to the reviewed input contains only the canonical replay records. [Canonical receipt](tdd-check.json) · [Preflight integration tests](../../../../gates/test/integration/pixel-text.test.ts)

## Checks run

- Verified the original hosted Unit plan and both job identities. Shard 0 job `144806577402` completed the diagnostic step in run `47262878553`, attempt 1. GitHub identifies `4c7d2beb3dbc163f00a38c8018910102fb0d786c` as the tested merge with parents `40fe524e78cf6c71e70d386fcf24e94f33a5517a` and `9b4f9f27ba9c34fa8abafd5b884eaa7c1bb26be8`. Both routes measured RGB at scale 1 with Chromium headless shell `1248` / `156.0.8078.4`, with 1,793 colored edges for Liberation Sans and 1,722 for the pinned Schibsted Grotesk sample. The receipt matches the separately retained bytes, and both sample and font digests match this tree. [Hosted observation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47262878553/job/144806577402) · [Tested merge](https://github.com/Ocelle-HQ/ocelle-components/commit/4c7d2beb3dbc163f00a38c8018910102fb0d786c) · [Receipt](hosted-pixel-text.json)
- Checked the retained local matched-profile output for all 14 passing cases in 11 files. It covers five source and strict-CSP fixture pairs, both glyph observations and the independent Link guard's two cases. The matched run used the original measured PR implementation. Browser observation, font and sample inputs, launch and test workflow code, and product assertions have the same bytes in the corrected candidate. Visual assets and launch inputs match the phase base. [Local run evidence](pixel-text.md#hosted-unit-observation-and-local-reference-match)
- Independently reran the ordinary Unit entry point for `gates/test/vitest-config.test.ts`. It exited 0 with all 15 tests passing. The new affected Plants list matches the recorded 326 selections, with zero judged, and the Mutation plan returns zero shards and cuts. Required hosted Plants, full Unit and Visual evidence remain subject to T006. [Round-one correction](round-1-fixes.md) · [Plants record](plants.md)

## Earlier findings

R1-01 is resolved. The old shard 1 returned one failed test in 62 files. The local ordinary Unit run reproduced that same exact equality failure with `observePixelText` in both received lists. The fixed test inserts only that name in sorted order and preserves both projects' exact browser-mode, viewport and `hasTouch` assertions. This is assertion maintenance verified by the ordinary Unit failure and success pair. The original preflight checkpoint supplies the behavior-changing red. [Original Unit failure](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47262878553/job/144806577346) · [Exact command assertion](../../../../gates/test/vitest-config.test.ts#L157)
