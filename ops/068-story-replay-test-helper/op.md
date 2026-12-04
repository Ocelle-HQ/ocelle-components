---
op: 068
triage: triage/068-story-replay-test-helper.md
issues: [29]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 068 — Preserve historical test helpers in replay

## Intent

Let the configured story runner replay final assertions with verified historical helper bodies when both live in one tracked test file. Keep the exact committed candidate check independent. The observed #29 blocker is in the replay overlay. Its original one-off dark browser failure remains unattributed. [Approved triage](../../triage/068-story-replay-test-helper.md) · [Issue #29](https://github.com/Ocelle-HQ/ocelle-components/issues/29) · [Existing phase review](https://github.com/Ocelle-HQ/ocelle-components/blob/fe87838e6936b7c355dcdda75a4d5bd01615bb04/ops/062-prose-table-test/reviews/phase-1/round-1.md)

## Acceptance

- A signed tests-only checkpoint uses the normal story proof. An ordinary temporary repository runs final same-file witnesses with a helper that must retain its independently observed historical behavior. The base and fix controls reach the exact expected assertions. The separate complete committed candidate is green and also runs a passing case outside the historical replay selection.
- The #29 verification reconstructs blob `3d53b42f22351f334868481f5d5462620cc8b384` from the two committed test blobs and replays all seven recorded identities. Ordinary installation, source attribution and error classification still decide each lane.
- A missing declared input, inconsistent declaration, incorrect producer or blob, ambiguous function, unrelated path, or attempt to touch assertion bytes is rejected. Subsequent metadata or scope edits cannot produce apparent historical red evidence. A complete ordinary replay still works for phases without a declaration. A different effective test overlay cannot reuse the same cache result.

## Constitution principles touched

- Principle VIII requires reached signed tests-only red, exact final test witnesses on the historical inputs, and a complete green committed-head lane. Independent review and landing keep the normal canonical pass requirement.
- The change is internal tooling with semver none. #111's causal evidence and test configuration remain independent. Coordination releases the shared runner write slot before implementation. [Constitution](../../.specify/memory/constitution.md) · [Shared ownership in PR #136](https://github.com/Ocelle-HQ/ocelle-components/pull/136)
