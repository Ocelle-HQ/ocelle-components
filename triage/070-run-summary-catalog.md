---
triage: 070
issues: [30]
decision: op
target: "run-summary-catalog"
in_scope: [30]
out_of_scope: [27]
semver: patch
spec_prompt: "For issue #30 and triage 070, make independent mission and op summary writes merge cleanly so ordinary pull-request CI can start, while preserving navigation to each signed per-run summary and its evidence."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T17:18:06Z
---

# Triage 070 — Run-summary catalog conflicts

## Issues read

[#30](https://github.com/Ocelle-HQ/ocelle-components/issues/30) is open and assigned to MOES-Media. It reports that parallel runs write the same index and can leave an otherwise mergeable pull request without its ordinary required checks. [Claim](https://github.com/Ocelle-HQ/ocelle-components/issues/30#issuecomment-7411996433)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [#26](https://github.com/Ocelle-HQ/ocelle-components/pull/26) and [#22](https://github.com/Ocelle-HQ/ocelle-components/pull/22) | Historical mission and op PRs | Reproduction evidence | Mission 005’s summary and op 004’s integration conflicted on the generated index. |
| [2026-11-12 flow log](../knowledge/speckit-flows/log.md#2026-11-12) | Governance evidence | In scope | Records the keep-fold-first decision and the follow-up to make run-summary indexing merge-friendly. |
| [Summary writer](../tooling/speckit/extensions/story/scripts/summary.sh) and [mirrored entry](../.specify/extensions/story/scripts/summary.sh) | Tooling | In scope | Each normal run writes its own summary, regenerates the same sorted index and signs the result in one commit. |
| [Required CI](../.github/workflows/ci.yml) and [landing skill](../.claude/skills/ocelle-land/SKILL.md) | Workflow | Compatibility constraints | CI uses the normal pull-request event. Landing reads the per-run record and follows the established fold order. |
| [#27](https://github.com/Ocelle-HQ/ocelle-components/issues/27) | Separately owned work | Out of scope | Independent lane. This op concerns run-summary publication and discovery. |

The historical Git three-way preview of `b47bc8887d932b7ce01ec17cba6e0d857b382a89` and `3a247ef5f684a102f95e433e7cf41550839c79e4`, with common base `64c61d9e2a33131ae3e0059f11fd5c97d53be6f0`, returned one content conflict in `knowledge/speckit-flows/runs/index.md`. A separate text-merge control started from the current catalog at `4b43c8458872da0466ebadd47484501dcd4c0091`. Two independent rows inserted at its next sorted position still produced one conflict. Current `summary.sh` still regenerates the shared file on ordinary writes. [Historical summary commit](https://github.com/Ocelle-HQ/ocelle-components/commit/b47bc8887d932b7ce01ec17cba6e0d857b382a89) · [Historical main commit](https://github.com/Ocelle-HQ/ocelle-components/commit/3a247ef5f684a102f95e433e7cf41550839c79e4)

## Decision

**Op**, with one phase and no public package surface change. The change is bounded to the normal publication and discovery of run summaries. Independent writes need a merge-safe repository representation. The same-position control shows that sorting or appending to the existing shared Markdown file alone cannot guarantee that. Static directory navigation or a deterministic read-time catalog can meet the outcome within existing lifecycle policy.

Run 069 is reserved by the overlay legacy replay work. No 070 triage, op or mission path was found in the repository’s refs and no 070 branch was advertised by origin.

## Scope

- Keep the normal run-summary entry and its mirrored tool copy aligned. A mission and an op completing independently from one base should each publish its own signed run summary. Their branches should combine cleanly when their only potentially overlapping output is summary publication.
- Preserve discovery and links for existing and new per-run summaries. Retain the per-run filenames, review, TDD and phase links, and signed history. Preserve the normal summary command’s outputs and landing consumers.
- Prove the existing defect with two independent normal runs and real Git merge behavior. Prove that the integrated candidate preserves both discoverable summaries, their source evidence and the existing signed summary path. Confirm the ordinary required PR route on the scoped candidate. The same test should catch distinct runs inserted at the same catalog position, including adjacent new IDs.
- The write scope is summary tooling, narrowly related workflow documentation and normal tooling tests. The shared test Driver, browser commands, scenarios, required checks, CI event triggers, rulesets, landing and fold order, merge-driver configuration and unrelated shared indexes are outside this work.

## Risks and open questions

The discoverable index must have a migration path for its current location. Check its incoming links and GitHub browsing alongside local use. A solution that depends on local merge configuration cannot establish mergeability on GitHub. Retain old signed entries and prove both development workflows against the same normal interface. The defined outcome gives the op sufficient scope to proceed without a product choice.

## What would change this decision

A maintained consumer that requires the old generated bytes or an unavoidable change to required workflow or fold policy would need separate scoping and an operator decision. A collision between two branches claiming the same run identity also needs distinct handling from the two independent runs in #30.
