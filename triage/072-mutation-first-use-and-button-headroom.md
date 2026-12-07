---
triage: 072
issues: [40, 55]
decision: fold
target: "specs/046-elements-mutation-dry-run"
in_scope: [40, 55]
out_of_scope: [11, 23, 33, 38, 42, 56]
semver: none
spec_prompt: ""
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T18:04:12Z
---

# Triage 072 — Continue first-use mutation evidence and button headroom

## Issues read

[#40](https://github.com/Ocelle-HQ/ocelle-components/issues/40) and [#55](https://github.com/Ocelle-HQ/ocelle-components/issues/55) are open and assigned to MOES-Media. Both have existing claims that place them in the same mission. #40 requires less repeated full Elements mutation dry-run work on the required path. #55 requires measured headroom on the historical button workload or a traceable current equivalent.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [Triage 046](046-elements-mutation-dry-run.md) and [mission 046](../specs/046-elements-mutation-dry-run/spec.md) | Approved scope | Fold target | FR-001–FR-007 and SC-001–SC-005 already define first-use admission, parity and headroom. |
| [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127) | Merged diagnostics and advisory comparison | Input | The squash at `4b43c8458` retains standard required selection. It delivers #38 and records #40 and #55 as open. |
| [Run 47287558938](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47287558938) | Historical advisory comparison | Input | Matches eight jobs. The slowest historical button job took 2,606 seconds against a 2,700-second cap. The receipt reports `firstUseMeasured: false` and `promotionEligible: false`. |
| [Run 47330059076](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47330059076) | Latest opt-in run on PR #127 | Input | Hosted metadata records `button-first` success in 2,657 seconds, `button-second` cancelled after 2,704 seconds and a failed comparison. |
| [#33](https://github.com/Ocelle-HQ/ocelle-components/issues/33) and mission 057 | Active retry policy work | Out of scope | Keep the ordinary Mutation command, report, required workflow, callable release path and timeout-verdict policy with their current owner. |
| [#56](https://github.com/Ocelle-HQ/ocelle-components/issues/56) | Button and Tooltip product work | Out of scope | Coordinate a stable measurement pin if its button or test changes land. |

## Decision

**Fold into mission 046.** The next increment is a test-first advisory accounting proof that can demonstrate whether an exact fresh-candidate path saves work once eligibility acquisition and verification are counted. The current compact path owes full controls for an unseen tested merge. Treat that path as a measured negative control for the promotion decision. Preserve all first-use and required-path conditions already approved by mission 046.

## Scope

- Derive a small complete benchmark and an authoritative job ledger that counts the standard path, candidate path, evidence acquisition, verification and unchanged work from matching workflow starts.
- Design an advisory current button-range sample on a pinned revision, with transparent line mapping and the applicable unchanged cap. Preserve failed, cancelled and absent jobs.
- Keep promotion and closure dependent on independently verified parity, actual first-use work and time, and two complete passing hosted button samples with the approved margin.

## Risks and open questions

Historical pair timings exclude acquisition and unchanged work. Shopping for a favorable button range or using the historical cap with current source would make its headroom result misleading. Mission 057 and later product changes can invalidate shared configuration or test inputs.

## What would change this decision

Complete exact first-use evidence can justify the separately reviewed promotion checkpoint. A proven cheaper standard button path can qualify #55 independently. Incomplete evidence preserves the existing required path and the open issue status.
