---
phase: 1
round: 1
verdict: changes_requested
base: 966eb6a61fe0436d4a49908fa5a553cb403c63c3
head: 582416cbed0c2e1ac76a43e16b0e231820f58153
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | [Storybook diagnostic reader](../../../../gates/lib/storybook-build.ts#L119) | The direct original error path accepts an `Error` prefix and returns the whole input segment. A Unicode line separator or bare carriage return inside a direct error survives into stderr, including the continuation after the first actionable detail. This breaks the one-line, undecorated cause in FR-001. | Add test-first coverage with a direct wrapped error containing a line separator and a bare carriage return. Extract the first actionable line or use the recognized wrapper when an actionable line cannot be established. Keep the native syntax, wrapper and unrelated-output controls. |

I ran the real Storybook build gate in a disposable config-error Plant tree, replacing the scratch configuration with a direct TypeError whose message ends its first line with U+2028. The CLI exited 2 with empty stdout. The stderr cause literally contained `TypeError: Broken settings<U+2028>Additional context`, where the marker denotes the actual separator. In a separate in-process check, pinned Storybook's `MainFileEvaluationError` and the ordinary gate emitter retained both U+2028 and a bare carriage return in corresponding direct errors. The existing esbuild transform path and its delimiter controls exercise a separate branch. [FR-001](../../spec.md#requirements) · [Gate emission](../../../../gates/lib/findings.ts#L27)

## Test quality

All six original assertion identities match between the signed test-only red, the final tests over the phase base and the canonical evidence, including project, file, test, source text and occurrence. The final source passes on `2d9c5fe54b5e4d9eed0a6ed515f6820952d650eb`. The reviewed head adds the disposition and replay receipts. The recorded ASCII and Unicode fixtures and the native CLI cases use exact streams, exit codes and messages. Existing signal, preflight, story-error and successful-index controls retain their purpose. Direct-original separator output is the missing case. [Canonical replay](tdd-check.json) · [Recorded red](red-phase.log)

## Checks run

- Independently ran eight selected tests across the two Storybook files. Both real configuration cases passed with exit 2 and empty stdout under their two terminal settings. Both real invalid-story cases passed with exit 1 and their exact named finding and summary. The local full focused receipt records 57 passing tests including the 445-story successful build, plus typecheck and scoped Code and Test ESLint. [Phase checks](plants.md#storybook-and-local-checks)
- Repeated affected listing from the phase base and matched 326 selected with zero judged. The existing ordinary placed Plant passed on the candidate and correctly rejected the base gate's exit-2 wrapper for omitting the syntax cause. The bounded full and aggregated verdict had identical structural findings. A complete shard was accepted for aggregation, and a missing report produced exit 2. [Placed Plant and CLI receipts](plants.md)
- Verified the package-only Content security command in the workflow and the scan of `packages/*/dist/`. Applied only the corrected command cell in memory to #131's four-column inventory and ran its actual comparison parser with that branch's registry and workflow. It accepted all 18 registered gates with zero findings. The landing candidate still requires the normal integrated check.
- Independently checked the reduced Mutation report on the passing source. Its single worker and 51 in-process tests killed all 52 changed-source mutants, with its checker array empty. The earlier typed Stryker run on the initial implementation exited 143 before producing a report. Full hosted Mutation and Plants remain due. [Mutation disposition](plants.md#storybook-and-local-checks)

## Earlier findings

First round.
