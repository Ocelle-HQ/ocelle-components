---
triage: 068
issues: [29]
decision: op
target: "story-replay-test-helper"
in_scope: [29]
out_of_scope: [27, 30, 61, 68, 111]
semver: none
spec_prompt: "From #29 and triage/068-story-replay-test-helper.md, make the configured story runner preserve verified historical test-helper behavior during canonical final-witness replay and independently validate the complete committed candidate. Prove the same-file helper case test-first, bind each replay to its actual tracked inputs, and preserve the existing failure and review requirements."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T08:57:05Z
---

# Triage 068 — Preserve historical test helpers in story replay

## Issues read

- #29 is open, assigned to MOES-Media and already claimed for this session. Its original 320 px dark prose-table failure at `c331ece` exposed no field-level difference and passed on repeat. The original observation remains unattributed. The narrow controlled result and the canonical replay blocker are documented on draft PR #132 at `fe87838e6936b7c355dcdda75a4d5bd01615bb04`. [Issue #29](https://github.com/Ocelle-HQ/ocelle-components/issues/29) · [Existing claim](https://github.com/Ocelle-HQ/ocelle-components/issues/29#issuecomment-7400648475) · [Draft PR #132](https://github.com/Ocelle-HQ/ocelle-components/pull/132)
- The repository assessment is pinned to main `3b61feff1b9fd686c0890a696f38a1bc7516bc38`. The local and tracked remote history of triage, ops and specs, the 64 registered worktrees, and the hosted branch search place the next unused identifier at 068.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #29 / PR #132 / op 062 | Existing test correction | Canonical evidence consumer | The signed red `4ede938e92e469f87932ad568bdb4460935cd99d` reached seven assertions. Final overlay and complete candidate both exit 0 because the canonical replay takes the corrected helper bodies with the final tests. The checked alternate ran the final assertions against the two historical helper bodies and reached all seven failures. The canonical report remains `fail`. [Exact phase review](https://github.com/Ocelle-HQ/ocelle-components/blob/fe87838e6936b7c355dcdda75a4d5bd01615bb04/ops/062-prose-table-test/reviews/phase-1/round-1.md) |
| #61 / PR #139 / op 061 | Existing motion test correction | Possible compatibility consumer, outside the op | The earlier two-file signed red reached four assertions. The later six-file canonical red exited 2 on a separate built Dialog close-control assertion, so its base lane ran zero tests. The final overlay would also restore a corrected helper, which is a static observation only. The draft candidate passed its six files. [Issue #61](https://github.com/Ocelle-HQ/ocelle-components/issues/61) · [Draft PR #139](https://github.com/Ocelle-HQ/ocelle-components/pull/139) · [Exact phase review](https://github.com/Ocelle-HQ/ocelle-components/blob/1387e580b987f4c4dbfa6b0099fabd6f21cf490e/ops/061-overlay-motion-test/reviews/phase-1/round-1.md) |
| #111 / PR #136 / mission 050 | Active shared replay ownership | Coordinate before shared writes | Its causal-data comparison establishes attribution for failures at unchanged assertion lines. Its assigned T013/T014 owners have the runner and integration evidence paths, and its later phase also owns historical replay compatibility. This op has an independently evidenced cause and acceptance case. [Issue #111](https://github.com/Ocelle-HQ/ocelle-components/issues/111) · [Draft PR #136](https://github.com/Ocelle-HQ/ocelle-components/pull/136) |
| #68 / op 058 | Shell fallback | Outside the op | It distinguishes test assertions from tool and setup failures in the optional shell fallback. The confirmed consumer uses the configured focused runner. [Op 058 triage](058-story-fallback-red-evidence.md) |
| #27 and #30 | Independent repository work | Outside the op | #27 owns manifest work. #30 owns parallel run-summary handling. The replay input change has no dependency on either. [Issue #27](https://github.com/Ocelle-HQ/ocelle-components/issues/27) · [Issue #30](https://github.com/Ocelle-HQ/ocelle-components/issues/30) |

## Decision

**Op, semver none.** This is a bounded repository tooling correction with one reproducible canonical comparison, an existing consumer, and an established requirement to replay genuine assertions. It introduces no public package surface. The configured runner restores each selected changed test path from the candidate during historical checks. That restores both the final witnesses and their corrected helpers when they share one file. The candidate check already runs the committed head independently. [Configured runner](../gates/bin/story-evidence.ts#L327) · [Phase replay setup](../gates/bin/story-evidence.ts#L532)

## Scope

1. Keep final runnable witnesses in the historical lane and preserve only their independently verified historical helper inputs. The #29 case must cover changed helper bodies inside the same tracked test file as the assertions. The reviewed final blob is `816b0d24b13f2275b869b75e0d9d8510e048623c`. Restoring `settledScroll` and `assertKeyboardRows` from the signed red produces `3d53b42f22351f334868481f5d5462620cc8b384`, which independently matches the retained patch and its exit-1 result with seven failures. Require the exact intended assertions in the composed historical lane and a clean, passing lane on the actual committed candidate. [Implementation evidence](https://github.com/Ocelle-HQ/ocelle-components/blob/fe87838e6936b7c355dcdda75a4d5bd01615bb04/ops/062-prose-table-test/reviews/phase-1/checks.md#canonical-replay-disposition)
2. Start with a signed, focused tests-only witness for the canonical runner. Bind the historical helper selection and effective overlay to exact tracked inputs, the signed red and its assertion identities. Require invalid or ambiguous inputs to remain invalid, including stale, missing, unrelated or inconsistent proof. Cache reuse must distinguish different effective overlays. Preserve the normal complete test selection at head, the existing replay stages and the existing rules for genuine assertion failures, worker errors and setup errors. The review and fold still require a canonical pass. [Replay cache inputs](../gates/lib/story-cache.ts#L92) · [Test-first constitution](../.specify/memory/constitution.md#viii-test-first-proven-non-vacuous-non-negotiable)
3. Expected implementation ownership centers on `gates/bin/story-evidence.ts` and the existing replay and workflow evidence tests. The planner should check `gates/lib/story-cache.ts` and `gates/test/story-cache.test.ts` for effective input keying, and use the existing selection adapter only if the replay seam requires it. Confirm the shared source and integration test slot with #111's T013/T014 owners before any writes to those paths. One owner should integrate the overlapping changes and verify the exact combined runner. Existing shared Driver, browser command registrations and owned browser scenarios have no planned writes.

## Risks and open questions

- A whole-file historical restore could discard final assertions, while a whole-file candidate restore reproduces the observed defect. The decisive missing input is a reviewed canonical receipt that binds the final witnesses and historical helper bytes together, reaches the same seven assertions, and independently passes the committed head. The existing alternate comparison supplies the expected result and exact input bytes for that witness.
- The shared runner write slot and exact integration base still depend on #111's pending work. Its phase evidence and assignment must be preserved through any reconciliation. The original #29 flaky field remains unknown, and #61's later canonical historical Dialog arm remains unproven.

## What would change this decision

Reclassify the work as a duplicate if an already reviewed shared runner change passes the exact same-file replay on #29 and preserves final head proof and failure classification. Consider #61 for a later compatibility check once its own canonical red can distinguish the four original assertions from the collateral Dialog failure.
