---
triage: 076
issues: [151]
decision: mission
target: "ands-m01-component-architecture"
in_scope: [151]
out_of_scope: [27, 33, 34, 40, 48, 55, 88, 152, 153, 154, 155, 156]
semver: none
spec_prompt: "From issue #151, epic #157 and this triage (076), run the ANDS M01 component-architecture mission: inventory every exported element at the actual mission base (53 at f99bd33fc, not the 52 the issue names), migrate each element to a co-located directory with an explicit barrel API, classify Atomic Design layers with mechanically enforced downward dependency boundaries and a proven gate:architecture, propose the new constitutional principle through the amendment process, and preserve every public export, manifest path, test, story, baseline, mutation and plants contract."
status: approved
decided_by: "human:MOES-Media"
decided_at: "2026-12-14T00:00:09Z"
---

# Triage 076: ANDS M01 — component co-location, barrel APIs and Atomic Design boundaries

## Issues read

- [#151](https://github.com/Ocelle-HQ/ocelle-components/issues/151) — open, labels `enhancement,ANDS`, no milestone, no comments, no formal sub-issues, no linked PRs. Operator-filed 2026-12-13T01:39Z as the first mission of the ANDS programme. Body: target architecture (one directory per element under `packages/elements/src/components/<layer>/` with `index.ts` barrel, co-located styles/tests/scenarios/stories), Atomic Design classification of every element, dependency-direction rules, Storybook navigation reorganisation, an `gate:architecture` gate with defect plants, a proposed constitutional principle, and a long preserve-everything contract list. Self-declares: "Treat this as a **mission** … not a bounded op."
- [#157](https://github.com/Ocelle-HQ/ocelle-components/issues/157) — parent epic, read in full: programme charter, research narrative, dependency table (M01 prerequisite: existing component constitution only), programme-wide invariants, closure criteria.
- [ADR-0093](https://github.com/Ocelle-HQ/docs/pull/23) — merged 2026-12-13T23:40Z into Ocelle-HQ/docs as **Proposed** (`doc_status: draft`). M02–M06 name it as prerequisite; #151 does not.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #157 | issue (epic) | parent epic — programme tracking, does not ship | #151 is ANDS mission 01; epic checklist tracks it |
| #152 | issue (mission) | blocked by #151 | canonical graph reuses M01's architecture metadata/graph; also gated on ADR-0093 ratification |
| #153 | issue (mission) | blocked by #152 (transitively #151) | dependency-aware CI consumes the graph |
| #154 | issue (mission) | blocked by #152 | agent kit consumes the graph |
| #155 | issue (mission) | blocked by #152, #154 | recipes consume graph and kit interfaces |
| #156 | issue (mission) | blocked by #154, #155 | consumer governance and adoption |
| #40 | issue | out of scope — contracts to preserve | elements mutation shards repeat the full dry run; M03 coordinates; M01 must keep mutation diff selection/sharding intact across relocation |
| #48 | issue | out of scope — contracts to preserve | Plants shard scaling; M03 coordinates; plants registry/fixture/selector contracts must survive relocation |
| #55 | issue | out of scope — historic | mutation shard near-timeout record; M03 coordinates |
| #33 | issue | out of scope | mutation timeout re-run; CI housekeeping, M03 territory |
| #34 | issue | out of scope | runner-cleanup bound; CI housekeeping |
| #88 | issue | out of scope — M05 coordinates | split-pane settings dialog recipe; not M01 surface |
| #27 · [spec 045](https://github.com/Ocelle-HQ/ocelle-components/tree/main/specs/045-manifest-dist-paths) · PR #142 | issue + spec + merged PR | completed constraint | shipped manifest dist-path contract: `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` discover elements non-recursively and map source→shipped paths; both must be re-pointed at the new layout without changing path semantics |
| [specs/046-elements-mutation-dry-run](https://github.com/Ocelle-HQ/ocelle-components/tree/main/specs/046-elements-mutation-dry-run) | spec | constraint | dry-run contracts that must survive relocation |
| [gates/README.md](https://github.com/Ocelle-HQ/ocelle-components/blob/main/gates/README.md) · `gates/bin/plants.ts` | gate docs + code | constraint | gate/plant inventory the mission must not weaken; `gate:architecture` joins this surface |
| [.specify/memory/constitution.md](https://github.com/Ocelle-HQ/ocelle-components/blob/main/.specify/memory/constitution.md) | constitution | amendment target | no existing structural principle (only Principle I framework-free naming and workflow rules); #151 proposes "Component Co-location, Encapsulation and Atomic Design Boundaries" via amendment |
| f99bd33fc (PR #108) | merged commit | drift | anchored popover landed 2026-12-13T18:08Z, after #151 was filed: mission base has 53 `ocelle-*.ts` element modules and 53 manifest modules, not 52 |
| PR #145, #147, #159 | open PRs | unrelated | no claim on #151; no in-flight architecture work anywhere in `specs/`, `ops/` or `triage/` |

## Decision

**mission.** Three independent triggers in the rule table: it requires design decisions (layer classification of all elements, the architecture-gate mechanism, the Storybook navigation approach), it spans more than one user story (inventory, migration, classification, gate, Storybook, documentation), and it spans packages (`@ocelle/elements`, storybook workspace, `gates/`, vitest/mutation configuration, CI workflows, docs). The issue is operator-filed and self-declares as a mission under the constitution.

Not `op`: not one bounded change, has open design questions, and carries a constitutional amendment. Not `fold`: no mission, op or spec in progress covers component architecture. Not `none`: no duplicate exists. Not `decision-needed`: the issue cannot be scoped any further without work; its prerequisite is the existing constitution, and the constitutional amendment is a gated step inside the mission, not a precondition for classifying it.

Semver `none`: a structural refactor that must preserve every public export, tag, attribute, event, slot, part, token, manifest path, story ID and baseline. No public surface changes.

## Scope

Covers #151 only, against epic #157. All 53 elements at mission base `f99bd33fc` (the issue's "52 … and any changes since this issue was filed" anticipated this drift). Explicitly excluded by the issue's own non-goals and preserved by this triage: new UI components, framework migration, visual redesign, package splits (including separate Atomic Design npm packages), public API cleanup, dependency upgrades, test-framework replacement, CI policy changes (mission 03), graph work (mission 02), and any weakening of existing gates, mutation or plants guarantees.

## Risks and open questions

1. **Storybook identity contract.** Navigation must be organised by layer while preserving story IDs, variants and baseline keys. If the pinned Storybook version cannot do this, the issue requires an operator decision before altering any identity contract — a likely mid-mission fork.
2. **Constitutional amendment.** The new principle needs operator approval through the amendment process. If it is rejected or conflicts with an existing principle, the gate scope and the mission contract need rework; reclassify then.
3. **Mutation/plants fragility.** #40, #55 and #48 record that mutation and Plants work is timing-fragile and contract-heavy. Relocation touches diff selection, shard configuration, equivalent-mutant records, planted defects, fixture repositories and config copies; `gate:architecture` must be proven non-vacuous with its own plants and must not lower any existing threshold.
4. **Manifest path semantics.** Spec 045's shipped-path contract (PR #142) must survive: the non-recursive discovery in both manifest scripts has to map the nested layout back to the same `dist/` module paths.
5. **ADR sequencing.** ADR-0093 is merged as Proposed, not ratified. #151 does not gate on ratification (its prerequisite is the existing constitution), but epic closure includes a ratification item; the operator may still prefer ratifying before implementation starts.
6. **Epic tracking is prose-only.** #157 lists missions as body links, not formal GitHub sub-issues; progress tracking depends on the checklist staying current.

## What would change this decision

- The operator requires ADR-0093 ratification (or a different ADR outcome) before M01 implementation: sequencing change only; still a mission.
- The constitutional amendment is rejected or collides with an existing principle: the gate and contract scope need rework; reclassify at that point.
- Story IDs cannot be preserved without baseline refresh: the identity-contract fork could split the migration into operator-approved phases.
- A concurrent mission or PR lands co-location first: fold into it.
- The operator wants Atomic Design layers as separate packages or a new release boundary: conflicts with the issue's non-goals; escalate.