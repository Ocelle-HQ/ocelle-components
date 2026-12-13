---
triage: 065
issues: [62]
decision: op
target: "test-driver-ownership"
in_scope: [62]
out_of_scope: [7, 8, 9, 13, 14, 15, 16, 61, 63, 73, 95]
semver: none
spec_prompt: "Op for #62 (triage/065-test-driver-ownership.md): record and compare shared test Driver declarations and owned scenario paths before implementation so parallel plans surface incompatible additions early, preserving both harnesses and deferring existing synonym consolidation."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T04:38:54Z
---

# Triage 065 — Prevent shared test Driver collisions before implementation

## Issues read

#62 requests an early way to spot overlapping changes to the shared test Driver. It proposes prefixes or mission-owned modules, planning visibility for concurrent additions, and a later consolidation of existing near-synonyms. The issue is open, assigned and claimed, with no labels, milestone, parent or sub-issues. Its timeline links PR #54. [Issue #62](https://github.com/Ocelle-HQ/ocelle-components/issues/62) · [Claim](https://github.com/Ocelle-HQ/ocelle-components/issues/62#issuecomment-7401382122) · [PR #54](https://github.com/Ocelle-HQ/ocelle-components/pull/54)

PR #54 records two distinct kinds of late conflict. The first merge renamed `press`, `click`, `hover`, `activeElement` and `viewportSize` on mission 014's side. For example, the two `viewportSize` declarations were a getter and a setter, and the two `activeElement` methods returned different shapes. The second merge dealt with `Target`, `ClickOptions`, `focus`, `computed`, `AxState`, the `AxScope` values and two different scenario files at `test/scenarios/link.ts`. That path became `test/scenarios/ocelle-link.ts` for mission 014. A method-name checklist alone would have missed both the type collisions and the same-path addition. [Merge notes](../specs/014-selection-input/reviews/landing/merge-notes.md) · [Operator decision 3](../specs/014-selection-input/reviews/landing/operator-decisions.md#decision-3--shared-scenario-driver-contract-conflict-2026-11-17) · [Flow findings](../knowledge/speckit-flows/log.md)

At the checked-out pin, `packages/elements/test/scenarios/driver.ts` still declares `press` and `pressKeys`, `click` and `clickTarget`, `hover` and `hoverTarget`, `activeElement` and `focusedElement`, and `viewportSize` and `setViewportSize`. The browser and in-process implementations each expose their own harness-specific driver types. A shared name can represent a different resolver, argument shape, native input action or readback contract. Any consolidation needs its own caller migration and evidence from both harnesses. [Driver declarations](../packages/elements/test/scenarios/driver.ts) · [Landing L1-05](../specs/014-selection-input/reviews/landing/round-1.md#findings) · [Landing L2-03](../specs/014-selection-input/reviews/landing/round-2.md#findings)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [#14](https://github.com/Ocelle-HQ/ocelle-components/issues/14), [PR #54](https://github.com/Ocelle-HQ/ocelle-components/pull/54) | Landed mission | Out of scope, precedent | Mission 014 supplies the exact collision inputs and the historical resolution. The proposed op addresses future plans. |
| [#16](https://github.com/Ocelle-HQ/ocelle-components/issues/16), [#8](https://github.com/Ocelle-HQ/ocelle-components/issues/8), [#15](https://github.com/Ocelle-HQ/ocelle-components/issues/15), [#7](https://github.com/Ocelle-HQ/ocelle-components/issues/7), [#9](https://github.com/Ocelle-HQ/ocelle-components/issues/9), [#13](https://github.com/Ocelle-HQ/ocelle-components/issues/13) | Landed harness consumers | Out of scope | Their overlay, header, layout, action, form and data-display tests establish existing contracts and ownership precedents. The later design choice to migrate these callers belongs with a separate consolidation proposal. |
| [#63](https://github.com/Ocelle-HQ/ocelle-components/issues/63), op 060 | Active pixel-test work | Out of scope, current shared-file example | Read branch `codex/63-pixel-text-rendering` at `11ac0d7a`. Its diff adds `observePixelText` and its `BrowserCommands` registration in `packages/elements/test/commands.ts`, with separate sample and observation modules and link tests in both routes. It adds no `Driver` interface method. The command file is a shared write that should be visible before dispatch. Raster parity and launcher behavior stay in op 060. |
| [#95](https://github.com/Ocelle-HQ/ocelle-components/issues/95), mission 053 | Active canvas work | Out of scope, current consumer example | Read branch `codex/95-canvas-host-clipping` at `bbafc500`. The signed Phase 1 test and implementation touched only the three canvas test files under `packages/elements/test`. The built case uses native Playwright input and existing audit and AX commands from `commands.ts`. Phase 2 task owners list the retained canvas, fit-geometry and built canvas tests. A consumer of shared commands need not claim ownership of their declarations. |
| [#73](https://github.com/Ocelle-HQ/ocelle-components/issues/73), [PR #94](https://github.com/Ocelle-HQ/ocelle-components/pull/94) | Landed canvas work | Out of scope | Establishes the canvas and its existing retained and built browser tests. Product focus and clipping behavior belong to the canvas work. |
| [#61](https://github.com/Ocelle-HQ/ocelle-components/issues/61) | Separate follow-up | Out of scope | The overlay timing failure came up in the same landing retrospective and has a separate observation cause. |
| [Worktree return check](../tooling/speckit/bin/worktree-return-check.sh) · [Planner ownership rules](../.claude/agents/planner-pim.md) | Existing workflow | In scope as a boundary | The planner assigns exact paths to its own workers. The return check compares disjoint file ownership after those workers return. #62 needs a comparison between concurrent mission or op plans before their implementation starts. |

## Decision

Use one op for a pre-implementation ownership check in the existing plan and task handoff. The result is test workflow governance with one observable outcome and no public package API or release change. The documented conflicts give a concrete acceptance case. Neither the raster op nor the canvas mission owns the cross-mission handoff, so keep this work independent.

## Scope

- During triage, flag work likely to write the shared harness. Before implementation is dispatched, the plan names the exact added or changed shared methods, types, command registrations and scenario paths, with the owning work, expected signature or meaning and touched harness files. Prefer existing members where both shape and behavior match. Keep helpers local where the shared interface is unnecessary.
- Compare the committed plan against the current base and the latest available records of active parallel work. Make the plan visible to peer sessions through the existing branch or orchestration handoff. Refresh the comparison when an addition changes or before another overlapping phase is dispatched. Missing peer information calls for an ownership check before declaring an overlapping addition clear.
- Surface incompatible reuse of the same declaration or scenario path before coding, with the affected owners and a documented choice to reuse, give the new behavior a distinct name or path, or schedule a single integration owner. Treat separate symbols in a shared file as a file coordination issue. Read-only consumers need no declaration ownership.
- Demonstrate the procedure using the recorded incompatible `press` shapes and the two `scenarios/link.ts` owners. A control using separate symbols or a read-only consumer confirms that the check assigns the right kind of overlap. Use an existing planning or task handoff and keep the rollout small.

## Risks and open questions

The existing task-path checker is limited to the workers supplied to it, so visibility across independently dispatched branches needs an explicit handoff. A visible name without its signature or semantics would miss the reason for the `viewportSize` and `activeElement` conflicts. A universal prefix rule could multiply the existing vocabulary. Start with visible ownership and compatibility checks. The exact case and documentation locations belong to the op plan.

## What would change this decision

A request to consolidate the existing Driver pairs would need a separately scoped design, callers and two-harness migration plan. A requirement for an organization-wide reservation service or a new mandatory check would add a separate automation and governance decision. A currently active workflow change that already establishes this same early comparison would justify a fold if it takes ownership of the historical collision controls.
