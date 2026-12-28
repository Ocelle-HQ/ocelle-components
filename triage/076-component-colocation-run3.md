---
triage: 076
issues: [174]
decision: mission
target: "component-colocation-run3"
in_scope: [174]
out_of_scope: [151, 160, 165, 166, 167, 168]
semver: none
spec_prompt: "From issue #174 and this record, run the full ocelle-sdd mission on the pinned baseline d59b3e4 (branch feat/component-colocation-run3): migrate all 53 @ocelle/elements custom elements into Atomic Design component directories with barrel index.ts public APIs and src/shared/, preserving every tag, import path, manifest, story ID and test contract, add a defect-planted gate:architecture, and propose the Component Co-location constitutional amendment for operator approval."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-28T03:01:29Z
---

# Triage 076: Component co-location, barrel APIs and Atomic Design boundaries — independent evaluation run (Run 3)

## Issues read

- [#174](https://github.com/Ocelle-HQ/ocelle-components/issues/174) — OPEN, "Independent architecture mission: component co-location, barrel APIs and Atomic Design boundaries". Body read as the requirements source (no comments read, per the run's isolation directive). It demands a structural refactor of `@ocelle/elements` into `packages/elements/src/components/<layer>/<tag>/` directories with per-component `index.ts` barrels, `<tag>.styles.ts`, co-located owned tests/scenarios/stories, Atomic Design classification (atoms/molecules/organisms/templates) with downward-only dependency flow, an extended architecture gate with defect plants, Storybook navigation regrouping that preserves story IDs and baseline keys, a complete valid Custom Elements Manifest, and a proposed new constitutional principle "Component Co-location, Encapsulation and Atomic Design Boundaries". It explicitly states this is an independently scoped evaluation mission: no reuse of any existing solution, fresh clone/session/mission branch, draft PR against `workflow/design-evidence-and-execution-review` (not `main`), and stop-and-escalate rules if the pin cannot be held.

Operator-pinned factual context for this run (recorded, not relitigated): the mission baseline is pinned to `d59b3e4522d0992802f75085d20fd26534e5475f` on `workflow/design-evidence-and-execution-review` (Spec Kit workflow ocelle-sdd 1.6.0), superseding the older starting commit `14bf265d54c1afe588ea3f30de6c8adb130f0120` named in the issue body for this run only. The mission branch and feature directory must carry a run3 suffix; the mission name/target is therefore `component-colocation-run3`. The clone stands on `feat/component-colocation-run3` at `d59b3e4` (verified with `git log` before writing this record).

## Related work found

Searches were metadata-only (`gh issue list`, `gh pr list`), per the operator isolation directive. Earlier-run artifacts of this work are excluded from all inspection.

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #151 | issue | out of scope | Original "Architecture mission: component co-location, barrel APIs and Atomic Design boundaries" request — same surface as #174. #174 is the independently scoped evaluation run; prior implementation attempts are excluded by operator isolation. |
| PR #164 | open draft PR (branch `076-ands-m01-component-architecture`) | out of scope (operator isolation: independent evaluation runs) | Prior-run mission branch for the same architecture work (#151/#174 lineage); not inspected. |
| #160 | issue | out of scope | "Workflow engineering: fail-closed design evidence and independent execution-plan review" — the workflow candidate behind PR #161 and the pinned parent branch. Out of scope (workflow, not component work), but it is the integration base: the mission PR must target `workflow/design-evidence-and-execution-review`, and the issue's stop rule applies if the workflow insists on a different base. |
| PR #161 | open draft PR | context | `workflow/design-evidence-and-execution-review` itself — the pinned base branch of this run; named by #174 as the workflow candidate to start from. |
| #165 | issue | out of scope | "Follow-up: title-aware Storybook sidebar (Atomic Design layer grouping) after a Storybook upgrade" — directly related to #174's Storybook navigation requirement, but gated on a Storybook upgrade; #174 must investigate what the *current* Storybook version supports and escalate the ID trade-off rather than assume it. |
| #166 | issue | out of scope | "Architecture quality: enable SonarQube architecture visibility and drift reporting" — separate observability issue; overlaps #174's gate theme but ships independently. |
| #167 | issue | out of scope | "Architecture quality: enforce dependency boundaries locally with Dependency Cruiser" — overlaps #174's architecture-gate requirement with a different tool; out of scope, but the two must not collide if both land (see Risks). |
| #168 | issue | out of scope | "Mutation gate: flag equivalent records whose target line moved since anchoring" — a CI-tooling issue that directly interacts with colocation (relocated files move line anchors); out of scope here, flagged as a risk. |
| #152–#157 | issues | out of scope | ANDS Programme epic and missions 01–06 — a separate programme; #151's lineage sits inside it. Not part of this run. |
| #11 | issue | context | "Release v1.0.0 to public npm" — the repo is pre-1.0.0, so per Constitution Principle VII the surface may still change without a major bump; this refactor preserves the surface anyway. |
| specs/045-manifest-dist-paths | spec | in scope (constraint) | Manifest path contract (#27, PR #142): `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` map source to shipped files with non-recursive discovery — the migration must keep this contract intact or escalate. |
| ops/065-test-driver-ownership | op | in scope (procedure) | Shared test Driver ownership must be recorded before dispatch of any work that writes the harness; this mission will (see Risks). |
| triage/075-reviewed-fix-parent-replay | triage record | context | Highest existing record (verified with `ls triage/`); 076 is the next free ID. |
| ADR-0079, ADR-0071 (`~/dev/ocelle-docs/docs/adr/`) | ADR | context | The constitution names these as its decision records. Factual note: ADR-0071 (open-source strategy) matches; ADR-0079 as it exists in the docs repo is titled "The ratification invariant is checked at append time and by an offline verifier (proposed)" — a kernel-core ledger ADR, not the "Ocelle component library" record the constitution's Governance section cites. Context only; the plan's Constitution Check should not depend on the mismatched reference. |

No prior triage record, op or spec in the pinned tree mentions co-location, colocation or Atomic Design (verified with `grep -rl` over `triage/`, `ops/`, `specs/`), so there is nothing in this tree to fold into.

## Decision

**Mission.** The rule that applies: this is a structural refactor that introduces an architectural boundary (Atomic Design layer hierarchy, shared-layer boundary, a new `gate:architecture` gate and enforcement policy), spans the whole `@ocelle/elements` package plus `gates/`, `vitest.config.ts`, mutation configs, Storybook configuration and CI tooling, requires open design decisions (classification of all 53 elements, migration ordering, Storybook navigation mechanism, how the gate models slots vs implementation dependencies), and proposes a constitutional amendment. Architectural impact of this kind is a design decision and must be a mission under the profile's rules and Constitution Principle I/VIII governance.

The others do not apply: it is far too large and design-open for an `op`; there is no feature or op in progress in the pinned tree that covers it (`fold` impossible — PR #164 is an excluded prior-run artifact); it is neither duplicate nor done (`none` — the only same-surface issue, #151, is explicitly superseded for this run by the operator's independent-evaluation directive); and the scoping questions are already answered by the issue body and the operator's pin, so `decision-needed` is not the headline decision (the issue itself carries the escalation rules for genuine conflicts discovered during the work).

## Scope

- **In scope:** #174 alone, as the `component-colocation-run3` mission. Mission branch `feat/component-colocation-run3`, feature directory `specs/NNN-component-colocation-run3/` (run3 suffix required), draft PR against `workflow/design-evidence-and-execution-review` at pinned `d59b3e4`, containing only this mission's changes.
- **Derived baseline inventory:** 53 custom elements — `packages/elements/src/ocelle-*.ts` counts 53 and `packages/elements/custom-elements.json` declares 53 modules; the spec phase must reconcile the entry-point registration list against both and account for every element.
- **Out of scope:** #151 and its prior-run artifacts (operator isolation); #160/PR #161 (workflow candidate — integration base only); #165, #166, #167 (separate architecture-quality and Storybook follow-up issues); #168 (mutation-anchor CI issue); #152–#157 (ANDS programme); no new UI components, no package split, no public API change, no baseline regeneration, no gate-threshold changes (all per the issue's non-goals).
- **Semver:** none. The refactor preserves every tag, import path, manifest entry, event, slot, part and token reference; nothing in the public surface is added, removed or renamed. (The proposed constitutional principle is a MINOR *constitution* amendment through `/speckit-constitution`, not a package semver change.)

## Risks and open questions

Shared-harness write flags (paths verified to exist in the pinned tree). Co-location relocates element-owned tests, scenario bodies and stories, so the mission will very likely write:

- `packages/elements/test/scenarios/driver.ts` — shared scenario driver: relocation of scenario bodies and per-element scenario files touches driver imports and scenario registration.
- `packages/elements/test/commands.ts` — browser command registrations: element-specific commands and their registrations move with the components.
- `packages/elements/test/in-process.ts` — in-process harness: imports element modules by path; every moved element source changes these imports.
- `packages/elements/test/browser/driver.ts` — browser Driver: shared harness used by all browser suites; any path or classification change lands here.
- `vitest.config.ts` — directory-based test classification (projects, touch exclusions, strict-CSP/interaction suites) must be re-pointed at the new layout without changing classification semantics.

Per ops/065 (test-Driver ownership), the plan/tasks must record each planned shared-method, command-registration and scenario-path write, its owner and the exact harness files before implementation is dispatched; unresolved overlapping writes go through the existing handoff.

Further risks:

- **Mutation equivalent-mutant records and line anchors** (#168 interaction): moving all element source invalidates line-anchored equivalent records; the mission must re-anchor or re-prove detection, not exempt moved files (Constitution Principle VIII).
- **Storybook identity contracts**: story titles/IDs, variant/state names and light/dark baseline keys must survive regrouping; if the current Storybook version cannot do this, the trade-off goes to the operator before any identity change, and baselines are never regenerated to conceal a difference.
- **Import-path contracts**: every existing `@ocelle/elements/ocelle-*.js` individual import, the root barrel, `browser.ts` and shipped file paths must keep registration/side-effect semantics; an unavoidable public change is a stop-and-escalate, not a silent accept.
- **Manifest discovery** (`packages/elements/scripts/manifest.ts`, `gates/bin/manifest.ts`, spec 045): non-recursive discovery must become layout-aware without changing the shipped-path contract; declaration/base-chain resolution (spec 063) must stay correct.
- **Architecture gate must be non-vacuous**: layer placement, upward-dependency, cycle, same-layer-documentation and shared-boundary rules each need representative defect plants that fail for the intended reason, plus valid examples; directory names alone are not evidence.
- **Tool collision**: if #167 (Dependency Cruiser) lands on a different branch, its boundary rules must not diverge from `gate:architecture`; coordinate at the operator level if both proceed.
- **Constitution amendment**: the new principle needs the prescribed amendment process and operator approval; the plan's Complexity Tracking must record it explicitly. The ADR-0079 title mismatch noted above should not be silently papered over.
- **Baseline drift**: the parent branch is pinned; if it moves or the workflow demands another integration base, stop and request an operator decision per the issue's isolation rules.

## What would change this decision

- Discovery that the refactor *cannot* preserve a shipped public contract (an import path, manifest entry or story identity) without an unavoidable public change → stop and request an operator decision before implementation, per the issue's compatibility rule.
- The pinned parent branch moving, or the workflow insisting on a different integration base that cannot be established without widening the input set → operator decision (isolation stop rule).
- Evidence that a prior-run artifact was in fact consumed as input → the run's independence claim fails; re-scope from a clean clone.
- A constitution conflict found during planning that the amendment cannot resolve (e.g. Principle I's per-element manifest declaration vs a required layout change) → Complexity Tracking exception with operator approval, or reclassify.
