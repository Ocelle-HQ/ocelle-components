---
triage: 076
issues: [174]
decision: mission
target: "component-co-location-atomic-design"
in_scope: [174]
out_of_scope: []
semver: none
spec_prompt: "Build the component co-location architecture from issue #174 and triage record 076: one directory per custom element under packages/elements/src/components/<layer>/, explicit barrel index.ts public APIs, Atomic Design layer classification with a downward-only dependency graph, an enforced non-vacuous gate:architecture with defect plants, and a proposed constitutional principle, while preserving every public export, manifest, Storybook, test and gate contract from pinned base 14bf265d on workflow/design-evidence-and-execution-review as a draft PR to that base."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-23T01:13:32Z
---

# Triage 076 — Independent architecture mission: component co-location, barrel APIs and Atomic Design boundaries

## Issues read

- [#174](https://github.com/Ocelle-HQ/ocelle-components/issues/174) — open, labels `enhancement` + `ANDS`, no comments, no milestone. Body: an explicitly independently scoped evaluation mission. Introduce component co-location (one directory per custom element under `packages/elements/src/components/<layer>/`), explicit barrel `index.ts` public APIs, Atomic Design layers (atoms, molecules, organisms, templates) inside the existing `@ocelle/elements` package, downward-only layer dependencies with documented same-layer exceptions, a complete classification inventory and dependency graph, Storybook navigation organized by layer while retaining story IDs and baseline keys, an enforced architecture gate (`gate:architecture`) with representative defect plants, and a proposed new constitutional principle "Component Co-location, Encapsulation and Atomic Design Boundaries" via the amendment process. Hard constraints: start from pinned commit `14bf265d54c1afe588ea3f30de6c8adb130f0120` on `workflow/design-evidence-and-execution-review`; do not fetch, inspect, compare against, cherry-pick or reuse other implementation attempts, feature branches, archived mission evidence, other PR diffs, review reports, issue discussions or prior agent memory; preserve every public surface, manifest, Storybook identity, test inventory and quality gate; deliver a new draft PR based on the parent branch (not `main`) containing only this mission; stop and request an operator decision if the pin cannot be established or a public change becomes unavoidable.

## Related work found

Per the issue's explicit independence rule, no deduplicate search over other issues, PRs, branches, review reports or prior sessions was performed, and this record's decision rules were not changed by it. The tree was listed read-only (`specs/`, `ops/`, `triage/`): no in-progress spec, op or triage record in this tree names this scope, and the highest existing triage record is 075.

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| PR #161 | pull request | input (cited) | The issue names it as the workflow candidate whose branch is the pinned parent; its content was not inspected. |
| PR #164 | pull request | collision risk | Open PR "076 ANDS M01: component architecture", base `main`; its `076-*` branch naming collides with this triage number. Public listing metadata only; content not inspected per the independence rule. |
| specs/045-manifest-dist-paths | spec | affected integration point | Cited by the issue: non-recursive element discovery and manifest source→shipped path mapping must be reworked for nested component directories. |
| ops/065-test-driver-ownership | op | shared write surface | Its Driver/scenario ownership procedure governs the overlapping shared test surfaces this migration must touch. |

## Decision

`mission`. The profile rule is explicit: architectural impact — restructuring ownership or dependency direction, introducing an architectural boundary, new architectural policy — is a design decision and must be triaged as a mission. This issue does all three: it restructures ownership of every element module and its owned files, introduces Atomic Design layer boundaries with a dependency-direction policy, and adds a new constitutional principle plus a new quality gate. It also spans more than one user story (inventory/classification, migration, gate enforcement, Storybook navigation, evidence), and the issue itself demands the full workflow with Architect Andy and reviewer roles rather than a bounded op. Not `op`: no bounded change without open design questions exists here. Not `fold`: no in-progress feature covers it and the independence rule forbids basing work on other attempts. Not `none`: the request is open and substantive. Not `decision-needed`: the issue is fully scoped and pre-declares its own operator escalation points; no product choice blocks scoping.

## Scope

One mission covering issue #174 only. The structural refactor cannot ship partially — a partial migration would leave parallel legacy layouts and unowned component files, which the issue's acceptance criteria reject — so the whole element library moves in one mission, `in_scope: [174]`, and no other issue is adjudicated (out of scope by the issue's independence rule, not by separate evaluation). Smallest independently testable outcome: every element co-located and classified, dependency boundaries machine-enforced, all pre-migration contracts proven unchanged.

## Risks and open questions

- Shared test surfaces (per /ocelle-run): this mission likely writes to the shared test Driver, browser command registrations and owned scenarios — it relocates test classification (`vitest.config.ts`, mutation configs), browser harnesses, scenario bodies and story dependencies. The op 065 / issue #62 Driver-ownership procedure must be applied to identify and coordinate those overlapping writes before dispatch; do not silently own a shared surface.
- Triage-number collision: open PR #164 ("076 ANDS M01: component architecture", base `main`) exists alongside this record's 076 numbering; its branch name `076-*` and this record could be confused by operators. Content of PR #164 was not inspected, per the issue's independence rule.
- Storybook: if the current version cannot organize navigation by layer while preserving story IDs and baseline keys, the trade-off goes to the operator before any identity contract changes; no baseline refresh to conceal differences.
- Public path contracts: if nested directories force an unavoidable shipped-path or manifest-path change, stop for an operator decision rather than accepting it; individual `@ocelle/elements/ocelle-*.js` import registration semantics must survive relocation.
- Pin integrity: the base must remain `14bf265d` on `workflow/design-evidence-and-execution-review`; if the parent moves, the workflow demands a different integration base, or a required pin cannot be established without widening inputs, stop and request an operator decision.
- The new constitutional principle and `gate:architecture` need operator approval through the prescribed amendment process; the gate must be proven non-vacuous with representative defect plants — directory names are not evidence.
- No gate thresholds, run policies or coverage may be changed to reduce load; historical specs/ops/triage/review records stay immutable (no bulk path rewrites).

## What would change this decision

- The operator withdraws the independent evaluation or approves reuse of a prior attempt → re-triage to `fold`/`none` per that direction.
- The pinned base cannot be established → stop for an operator decision and re-triage.
- Investigation shows a public-surface change is unavoidable → re-triage with semver major and an operator decision on the compatibility contract.
- The operator re-scopes the work (e.g. gate separately from migration) → re-triage; the issue's no-parallel-layout criterion argues against splitting.
