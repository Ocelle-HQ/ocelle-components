# Phase 3 review fixes

| Finding | Resolution | Red test | Where |
| --- | --- | --- | --- |
| Candidate omits a standard input | Fixed. Compare the exact requested input multiset and the normalized actual effective ranges and per-mutant outcome multiset. | Omitted input, differing effective range, differing mutation status. | Advisory ledger plan and outcome checks |
| Artifact carries unrelated or stale evidence | Fixed. Match archive digest to hosted digest and bind uploader, attempt, run, head and artifact creation to the current job window. | Earlier and later creation, unrelated uploader or attempt, mismatched digest. | Advisory timing receipt checks |
| Metadata acquisition has no initial run | Fixed. A verified zero-work acquisition still contributes its complete runner and wall times. | Zero initial runs and zero initial-test time with full acquisition cost. | Advisory timing and accounting |
| Acquisition queued before first use | Fixed. Use the authoritative workflow creation boundary and reject out-of-window workflow and job queue times. | An acquisition workflow enqueued before the candidate. | Advisory workflow and job windows |

The signed fix checkpoint records ten new assertion failures. Scope remains advisory. Required selection, mutation reporting, timeout policy and #55 hosted measurement remain independent.
