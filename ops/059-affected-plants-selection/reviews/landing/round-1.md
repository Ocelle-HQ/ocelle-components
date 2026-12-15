---
scope: landing
phase: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 8f9f306d07152725fe413f479440f0f70905d89b
head: 636d6538d73f146304ec308be51051aa2e96dc82
tree: de4471759b91af4d2a74bf551bcde36200a24b22
tdd_check: pass
---

# Landing review, round 1 (PR #135, op 059)

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | blocking | [Changed-path order](../../../../gates/bin/plants.ts#L713) | SonarCloud failed on published head `b1faa6428d4ab8b336c1ee2dac3ef0aa7afcca48` with one annotation on the implicit string sort in changed-path enumeration. The annotated source blob `627dd331eb2dbd5f6ad087a9ed189459046e8d25` matches the reviewed integrated tree exactly. | Specify an explicit deterministic comparator that preserves the current exact UTF-16 path order, deduplication and first-fallback explanation. Verify ordering with path spellings that distinguish code-unit and locale collation. Confirm Sonar and the required checks on the resulting exact candidate. |

The current implicit sort has an observable effect on which full-fallback path the command reports. A locale-dependent reorder can change that diagnostic or which path is named as the first selector. The landing correction should preserve the existing affected-mode order while satisfying the check. [SonarCloud check](https://github.com/Ocelle-HQ/ocelle-components/runs/144835954535) · [Selector order](../../../../gates/lib/plant-runner.ts#L474)

## Integrated behavior and evidence

- The selector resolves the baseline once and uses it for both the effective tree change scan and base manifest reads. Recognized narrow comparisons require agreement with the tracked modes and the held regular-file observation in the requested checkout. A failed comparison, unsupported manifest shape, changed export value or order, or unavailable descriptor observation keeps the full selection. Only literal additive elements exports admit the documented reader families, with explicit release-family handling when registered. All cases keep the first selecting path and existing inventory order. [CLI comparison](../../../../gates/bin/plants.ts#L647) · [Manifest impact](../../../../gates/lib/affected-manifests.ts) · [Selector](../../../../gates/lib/plant-runner.ts#L424)
- Four focused real CLI checks passed on the reviewed tree, covering effective working versus staged content, the four root Vitest reader families, the literal PR #82 exports and a missing report. Five focused in-process release and registry selection controls also passed. An unavailable affected base returned exit 2, empty stdout and the exact existing cause. The standard plan returned shards 1–77, and the clean affected listing selected zero of 327 and judged zero.
- The required workflow, registry, package source, exports and lockfile match current main. Required Plants still uses the ordinary plan, shard and verdict routes, with complete reports. The phase's placed proof records actual one-case execution in both descriptor environments, with three wrong-selector negatives at the intended assertion. The five-file integrated replay retains eight phase and three fix-1 assertion identities and passes on integrated source `84147104b234f5f421492ff8e77508882ed9a460`. The reviewed head adds only replay records. [Integrated replay](../phase-1/tdd-check.json) · [Placed Plant proof](../phase-1/round-2-fixes.md#placed-proof-controls) · [Phase review](../phase-1/round-3.md)
- The local affected listing is selection evidence. The earlier local Mutation run stopped before a verdict. Full hosted Plants, Mutation and the rest of required CI still apply to the exact final head. [Plants and Mutation receipts](../phase-1/plants.md)
