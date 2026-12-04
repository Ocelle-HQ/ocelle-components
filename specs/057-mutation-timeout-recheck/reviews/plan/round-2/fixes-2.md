# Squad round 2 fixes, pass 2

| ID | Resolution | Where |
| --- | --- | --- |
| PLAN-FRESH-2-002 | fixed | Bind both timers and the same protected physical worker entry for matched eligibility. Require a strictly greater verified remaining allowance at retry entry, bounded by the reserved shutdown window. Refuse before send when the bounded entry cannot fit and fail closed before delegation on unexpected late arrival. Exercise both separate delayed controls after a valid timer arm. [Entry comparison](../../../contracts/mutation-recheck-evidence.md#original-and-retry-evidence) · [Send and cutoff policy](../../../contracts/mutation-recheck-evidence.md#deadline-and-caller-evidence) · [Witnesses](../../../quickstart.md#measure-the-entire-allowance) |

The 10- and 75-minute ceilings, existing initial-test policy, held runtime and current required Mutation path continue to govern the advisory proof.
