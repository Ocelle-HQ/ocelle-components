# Stock shard 77 calibration and remaining inputs

The [independent inventory and resource contract](advisory-inventory-and-resource-proof-contract.md) permits a separately reviewed stock cleanup calibration for #34. #48's prepared transport and scaling qualification remain open. No workflow, trigger, provider configuration or protected route changed for this record.

## Exact historical observation

[CI run 47425821697, attempt 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47425821697/attempts/1) tested PR #132 head `81b31865204bcb29f52c4c762f38fc87ed13f154` and synthetic merge `1aac60e6bb8cd606e6979530aecd6e72b2ec025c`. The merge's ordered parents are `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` and the PR head. Its tree `35442c4e7b2dffca0709c7f51eae374ec3060804` equals landed `aa99e4b8b1266857a267cdef6d0448330a6eb6c4`. The exact CI workflow blob `ca6d20036f6bc61ba3f4116f68574796dfbebf52` and shared setup blob `3c8211a282364e46895d9bdc0d173f85402fddbf` also match main `bba4a28db59585c8eebb9ee4ab8c306666359428`.

The exact-attempt GitHub jobs API records these UTC intervals for [successful Plants shard (77), job 145366253871](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47425821697/job/145366253871). Under the pinned plan, the existing `axe/pass-second-render` control occupied that shard.

| Interval | Start (UTC) | Completion (UTC) | Reported elapsed |
| --- | --- | --- | --- |
| Whole job | 2026-12-04 21:10:15 | 2026-12-04 21:19:47 | 572 s |
| Stock deletion, step 3 | 2026-12-04 21:10:16 | 2026-12-04 21:12:25 | 129 s |
| Ordinary Plants gate, step 7 | 2026-12-04 21:12:48 | 2026-12-04 21:19:44 | 416 s |

The whole job exceeded its 570-second bound by two seconds. Step 3 alone exceeded the proposed 45-second admission-and-recovery allowance. Its interval describes the legacy unconditional deletion. The API does not witness target validation, safe writer termination or recovered capacity. The gate's independent completion supports the existing workload control.

Step 8 sampled rounded `df -h /` at 21:19:44. The standard receipt upload at step 9 and the successful post-setup and post-checkout steps 19 and 20 followed it. The sample lacks verified work-mount identity, exact available bytes and a bound on later writes. The terminal storage verdict is therefore unverified. These historical timings describe one observed run and cannot predict a fresh arm or the remaining matrix.

## Smallest admissible next calibration

After the phase gate and independent review of an actual layout, use one same-repository, direct-only advisory job for each of two matched arms. Run the same stock `gate:plants -- --shard 77` on an exact fresh tested merge in each arm. Verify that the fresh stock plan still assigns only `axe/pass-second-render` to that shard. Pin the workflow, checkout, shared setup, cache conditions and runner layout across arms. Keep verification and its read-only metadata credential outside the measured worker. The stock CI and reusable release callers keep their existing steps and permissions.

1. For the sufficient-reserve arm, verify the mounted work, workspace, temp, cache and dependency-store roles before setup and preserve the matching stock setup, gate and upload sequence. Measure integer available bytes through a held work descriptor after the last foreground upload. Collect the original log and official terminal job and step records independently. Subtract a proved upper bound for subsequent writes on the same backing pool, including logs and post actions. Require at least 4,294,967,296 bytes after that deduction and official successful completion within 570 seconds for a positive calibration result.
2. For the recoverable low-reserve arm, use an independently provisioned disposable limit on the actual affected pool. Recheck owner and held target, parent and mount identities, aliases and traversal before acting on fixed approved disposable roots. Stop and verify writers, preserve an external sentinel and sibling, then recheck recovered availability through the held affected descriptor. Measure the complete validation-to-recheck interval and require no more than 45 seconds. Continue to the matched stock work only after sufficient verified recovery. Admit the terminal time and reserve independently of cleanup. Unknown ownership, a live writer, an unbounded interval or insufficient recovery leaves the proof unresolved.

The checked-in standard runner label supplies neither the reviewed ownership and backing-pool layout needed for these controls nor an independent cap on later writes. A worker's path prefixes and its own summary cannot certify those facts. The current stock and advisory workflows have no approved producer for this two-arm proof. A successful two-arm calibration would support those specific observations and leave unrecoverable and broader workload controls, any required Docker and Podman storage profiles, and held-out matrix qualification open. The next local synthetic work remains the existing test-first admission fixture, after its phase gate.
