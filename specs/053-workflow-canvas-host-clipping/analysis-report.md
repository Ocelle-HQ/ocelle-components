---
analyzed_at: 2026-12-04T02:42:10Z
head: dd21d5aa70cb213ae54be3e03e0f3da0426213b9
critical: 0
high: 1
medium: 2
low: 0
coverage: 100
---

# Specification analysis report

| ID | Category | Severity | Locations | Summary | Recommendation |
| --- | --- | --- | --- | --- | --- |
| C1 | Acceptance coverage | HIGH | `spec.md:34–45`, `:74–76`, `tasks.md:14`, `:28–30` | Phase 1 exercises native eligibility for a proven unapplied reference. The Phase 2 tasks call for eligible and clipped named outcomes and one curved placement pocket, but do not explicitly exercise Reveal and Follow with an unapplied reference. An already-visible CSS fixture could satisfy the task while the SVG no-op branch incorrectly sends a proposal. The spec also calls for named Reveal under each supported custom form. | Add to T013 an end-to-end no-clip and proven-unapplied reference pair. Run both named controls to the same native action with zero viewport or edit requests. Name the supported CSS and local SVG forms in the clipped Reveal witnesses while keeping the single pinned off-center pocket and its host-acceptance proof. |
| C2 | Testability | MEDIUM | `plan.md:40`, `:56–64`, `tasks.md:13–15`, `:18`, `packages/elements/src/ocelle-workflow-canvas.ts:1190–1205`, `:1782–1796` | T008 covers named editor restoration. The stated red cases exercise Fit and the named Reveal/Follow routes but do not pin editor restoration with a clipped ring. Completion directly focuses the connection trigger after synchronously notifying the host, while cancellation uses a separate retained initiator. A shared helper can pass all named-reveal and Fit cases even if an editor call site still bypasses it. | Include the editor paths in T003's retained witness. Keep the candidate's border visible with a clipped ring, prove a fully visible fallback, unchanged scroll and no recovery request beyond an explicit edit. Include a synchronous host focus claim during completion. |
| I1 | Lifecycle | MEDIUM | `tasks.md:36–42`, `.specify/extensions/story/scripts/units.sh:28–41`, `.claude/skills/ocelle-run/SKILL.md:121–125` | T018–T020 have correct prerequisites and are intentionally outside the two behavioral phases, but `units.sh` only emits numbered phases. The step that dispatches work from `units.sh` will reach feature approval without selecting these tasks. SC-004 is mapped to task text but the match, report and evidence can remain pending at that gate. | Keep the benchmark outside behavioral TDD. Record an explicit orchestrator handoff to the verification owner after Phase 2 review and require T018–T020 and the exact-candidate report before the feature is ready for landing. |

## Coverage summary

| Requirement | Has task | Task IDs | Notes |
| --- | --- | --- | --- |
| FR-001 | Yes | T002–T004, T006–T009 | CSS curves and concavity, local SVG units and tree, effective style and fixed-URL secondary target churn. |
| FR-002 | Yes | T002–T004, T006–T009 | Full-outline boundaries, effective composition and overlap, live focus and activation, raw AX and named discovery. |
| FR-003 | Yes | T003–T004, T007–T009 | At-rest removal and restoration before input, trusted capture, exact action, source/handle cancellation and no requests, sequential entry separately. |
| FR-004 | Yes | T011–T017 | Off-center host-accepted placement, provisional and zero-request paths, Reveal/Follow identity and pending focus ownership. See C1. |
| FR-005 | Yes | T003–T004, T007–T009, T012–T017 | Prospective HTML outline uses the candidate's own axis scales, independent of the SVG map. Scaled Fit, host scroll and request stream, named focus, read-only and ownership controls. See C2. |
| FR-006 | Yes | T002–T004, T006–T009, T013, T017–T018 | Proven-unapplied versus applied/unverified clips, native and AX exclusion, named discoverability, offline strict CSP and supported controls. See C1. |
| FR-007 | Yes | T019–T020 | Exact separately built baseline and candidate, small and large graphs and captured operation outcomes. See I1. |
| SC-001 | Yes | T003–T004, T008–T009 | Built strict-CSP geometry and retained live proof, no stale capture or requests, same action restored in raw AX with separate Tab and Shift+Tab assertions. |
| SC-002 | Yes | T011–T017 | Actual host acceptance of one exposing proposal, zero eligible proposals, no extra edit/request, focus ownership, both scroll axes and light, dark and forced colors. |
| SC-003 | Yes | T002, T004, T009, T013, T017 | Rectangular and polygon controls and the existing offline built policy. |
| SC-004 | Yes | T019–T020 | Pinned runtime, exact geometry, matched trial order and counts, targeted input positive controls, timing, operation evidence and incomplete trials. See I1. |

## Constitution and phase order

No constitution conflict identified. Both behavioral phases pin a clean base and require assertion-level red and independent review. `units.sh` returns nine tasks for Phase 1 and eight for Phase 2. The Phase 2 red deliberately runs on reviewed Phase 1, with native eligibility and recovery delivered before custom placement and pending handoff. Each marked parallel group has disjoint write paths. The three measurement and documentation tasks depend on Phase 2 review. The retained `elements` fixtures are in Stryker's project selection, and the independent `elements-browser` fixtures cover strict CSP, trusted targeting, Axe and raw accessibility-tree membership. The policy, entry point, controlled viewport and public surface are preserved by the plan.

## Unmapped tasks

None. Phase pins and replay evidence support the red/green and review requirements. T018 delivers the approved consumer contract and does not add scope.

## Metrics

- 7 functional requirements and 4 buildable success criteria, each mapped to at least one task.
- 20 tasks across two behavioral phases and post-phase verification. Coverage 100% by requirement ID. Coverage of every described acceptance example is subject to C1 and C2.
- 0 ambiguities, 0 duplications and 0 critical issues.

## Next actions

Tighten the named no-op and editor recovery witnesses before the corresponding red commits. Record post-phase verification ownership and completion in the orchestrated run before landing.
