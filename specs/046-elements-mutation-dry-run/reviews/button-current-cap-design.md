# Current-cap button measurement design for #55

The ordinary CI workflow is a pull-request workflow. It derives `BASE` from the PR event, runs the standard mutation planner and executes every matrix row. Its dispatch surface has no selector filter. The ordinary plan from the original ancestral base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f` to the current source has 609 rows, beyond the Actions matrix ceiling. The existing compact advisory workflow pins an older button tree, a different line range, and the historical 45-minute cap. The other inspected hosted proof workflows use fixed source bases or selectors.

## Neutral comparator specimen

The scratch specimen keeps the tested tree equal to main `4b43c8458872da0466ebadd47484501dcd4c0091`, tree `fd064bc96e8f7ecd17bf4d8e1bf9abaa71f15419`. In its unpublished compare base, Git omits button lines 601–674 and code block lines 1–31. Its unpublished signed head restores both original blobs. The two differing files are the only diff between these local comparison commits. Neither pin changes the protected branch.

| Pin | Identity |
| --- | --- |
| Neutral PR base | `3dc2ac7d1fb307d66e041d9f63a20504d07ce5b9` |
| Neutral base tree | `9416a96a3a672ec8a3a250dc60f0501e614a14af` |
| Exact source-restoring PR head | `af152605b459f7202d74ef7fed5c90bf2e0cac7e` |
| Verified local merge tree | `fd064bc96e8f7ecd17bf4d8e1bf9abaa71f15419` |
| Ordinary CI workflow blob | `ca6d20036f6bc61ba3f4116f68574796dfbebf52` |
| Shared setup action blob | `3c8211a282364e46895d9bdc0d173f85402fddbf` |
| Lockfile blob | `7b883ac9dbdd3866f907a7102f401575bb1f1a69` |
| Elements mutation config blob | `f1a52542503f80fbe36da9271db6b1ebb7846957` |
| Vitest config blob | `17893af3f8df99853603ce595573c5b5a46fe60d` |

Node 26.13.0 ran the ordinary `gates/bin/mutation.ts --base <neutral base> --plan` command on the clean source-restoring checkout. Its four rows matched the projected neutral plan. The first three rows matched the original-base planner rows and the exact selected/effective mutation arguments. The original-base third row includes the Code block sibling.

| Expected ordinary matrix row | Changed lines | Interpretation |
| --- | ---: | --- |
| `packages/elements/src/ocelle-button.ts:601-630` | 30 | Button arm 1 |
| `packages/elements/src/ocelle-button.ts:631-660` | 30 | Button arm 2 |
| `packages/elements/src/ocelle-button.ts:661-674,packages/elements/src/ocelle-code-block.ts:1-30` | 44 | Button arm 3, paired with the original Code block input |
| `packages/elements/src/ocelle-code-block.ts:31-31` | 1 | Auxiliary row. The comparator needs one extra Code block line to make the planner emit its original ranged selector. |

The full source and configuration trees are identical at the tested pin. The neutral PR would run the original gate and 75-minute Elements jobs. It supplies **equivalent measured shard inputs with a substitute compare base**. The literal historical-base SHA remains a different input. A requirement for that SHA or raw Mutation JSON uploads would require a dedicated advisory harness or another independently reviewed evidence route.

## Prospective hosted receipt

1. If adopted, use a same-repository, never-merged measurement PR targeting the dedicated comparator base. Verify the event's base and head and the actual hosted synthetic merge's parents and tree. The compare base is a fixture, so the tested checkout must restore the exact tracked tree before any setup or checks.
2. Run two complete fresh attempts on the same pins. For each attempt, pre-enumerate the four selector/count rows above, with the three button-containing rows as the acceptance arms. Capture the ordinary Mutation plan and verdict jobs too. The UI can truncate mixed-matrix display names, so reconcile the full selectors in actual job logs before accepting each assigned numeric job ID.
3. Preserve the authoritative Actions run and current-attempt paginated jobs metadata. Bind the posted run and job IDs, attempt, workflow, PR pins, tested merge, runner image and architecture, setup/cache conditions, `BASE`, `FILES`, ordinary gate process outcome, actual job conclusion, start, completion and setup-inclusive job duration. Archive the received jobs and logs with SHA-256 digests and reconcile missing, cancelled or failed jobs. The ordinary Mutation jobs expose job logs and produce no uploaded Mutation report artifact.
4. Require the complete expected button inventory to pass in both attempts on comparable hosted setup. For the existing 4,500-second cap, the slowest complete passing button arm must take no more than 3,000 seconds under SC-005. Keep the 45-minute historical evidence separate. A later main or button input change requires a fresh scope and pinned plan comparison.

The local selector equivalence receipt SHA-256 is `7b433ab9735e9aa63ae174d2c6bbbf152bc009f8e36b8bf1a68c28f0f3c0de9f`. The ordinary four-row plan SHA-256 is `eb7eaa118803a7b01ce7b074a86ebf0f8eedf1911806f02a83dd8aebb40a6689`. This is a local design result. The hosted PR, run, attempt and job IDs are unassigned.
