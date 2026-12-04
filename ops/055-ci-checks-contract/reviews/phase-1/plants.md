# Plants of phase 1

- base: d3e130edeb91e6e82e6d746600af36e35a05940d
- command: pnpm run gate:plants -- --affected d3e130edeb91e6e82e6d746600af36e35a05940d --list
- exit: 0

Shared gate source selects the complete inventory. The [standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf) leaves that full run to hosted Plants. The list judged no plants.

```text
$ node gates/bin/plants.ts -- --affected d3e130edeb91e6e82e6d746600af36e35a05940d --list
note: affected: every plant, by gates/bin/plants.ts (shared gate source)
plants: affected since d3e130edeb91e6e82e6d746600af36e35a05940d: 331 of 331 plants selected, none judged (--list)
```

A clean scratch repository held the exact live registry, workflow, contract and all Plants fixtures. A historical prose edit to the contract was its only diff, selecting the entire registry set while exercising the round 1 fix. The command was `node <gate checkout>/gates/bin/plants.ts --root <scratch repository> --affected HEAD`. It exited 0. The output includes the original eight registry cases and five seeded contract cases.

```text
note: affected: plants/fail-affected-in-plant-check, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-contract-check-name, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-contract-helper, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-contract-job-id, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-contract-missing-check, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-contract-stale-count, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-gate-without-entry, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-gate-without-job, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-shard-in-plant-check, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-skip-container-in-ci, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/fail-skip-container-in-shard, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/pass-matching, by specs/001-repository-foundation/contracts/ci-checks.md
note: affected: plants/pass-split-plant-jobs, by specs/001-repository-foundation/contracts/ci-checks.md
note: plant time: plants/pass-matching: 0.0 s
note: plant time: plants/fail-affected-in-plant-check: 0.0 s
note: plant time: plants/fail-contract-check-name: 0.0 s
note: plant time: plants/fail-contract-job-id: 0.0 s
note: plant time: plants/fail-contract-missing-check: 0.0 s
note: plant time: plants/fail-contract-stale-count: 0.0 s
note: plant time: plants/fail-gate-without-entry: 0.0 s
note: plant time: plants/fail-gate-without-job: 0.0 s
note: plant time: plants/fail-shard-in-plant-check: 0.0 s
note: plant time: plants/fail-contract-helper: 0.0 s
note: plant time: plants/fail-skip-container-in-ci: 0.0 s
note: plant time: plants/fail-skip-container-in-shard: 0.0 s
note: plant time: plants/pass-split-plant-jobs: 0.0 s
plants: affected since HEAD: 13 of 331 plants judged, every plant as expected; not the Plants check
```

After the round 2 Markdown correction, the full affected list again selected 331 cases and judged none. The same registry-only proof used the updated gate against an exact scratch copy of the case inventory with a historical prose edit. All 13 selected cases returned their expected results.

After the round 3 Markdown correction, the same full affected list exited 0 with 331 selections and no judged cases. The registry-only scratch comparison using the corrected gate and a historical prose edit also exited 0 and judged all 13 selected cases as expected.

After the round 4 line-ending correction, the same full affected list exited 0 with 331 selections and no judged cases.

For round 6 the same full affected list exited 0 with 331 selections and no judged cases. The registry-only scratch run with the exact live files and a historical prose edit judged 13 of 331 cases as expected and exited 0.

For the hosted round 7 correction at `d41e010d`, the phase-base affected list selected all 331 cases and judged none. The real `plants.ts --root <fixture> --affected HEAD` command on the scratch registry, workflow and contract judged all 13 registry cases as expected and exited 0. The fixture uses the candidate bytes and changes only live contract prose after its initial commit. Full hosted Plants remains required.
