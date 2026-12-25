# Implementation Plan: Component co-location, barrel APIs and Atomic Design boundaries

**Branch**: `076-component-co-location-atomic-design` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/076-component-co-location-atomic-design/spec.md`, approved triage 076, issue #174.

## Summary

Restructure `@ocelle/elements` from 53 flat element modules into one directory per custom element under `packages/elements/src/components/<layer>/<tag>/` (Atomic Design layers), with explicit `index.ts` barrel APIs, component-owned styles/tests/scenarios/fixtures/stories co-located, genuinely shared modules in `src/shared/`, and a new non-vacuous `gate:architecture` enforcing placement, downward-only layer dependencies, documented same-layer edges, acyclicity and the shared boundary. Every pre-migration public contract is preserved except the changes the issue explicitly routes to the operator, all now decided: shipped module paths become nested with export keys unchanged (PD-1), Storybook navigation re-layers by Atomic Design with story ids pinned via `parameters.__id` so baseline keys and the axe-exception chain stay byte-identical (PD-2), and element-owned stories co-locate in the component directories (PD-3). A new constitutional principle (MINOR) records the architecture; historical records stay immutable.

## Technical Context

**Language/Version**: TypeScript (strict, `erasableSyntaxOnly`, nodenext) on Node 26.13.0 (pinned), pnpm 12.16.1 (pinned).

**Primary Dependencies**: Lit 3.3.3; `@custom-elements-manifest/analyzer` 0.11.0 (manifest generation); Storybook 10.6.5 (`@storybook/html-vite`); Vitest 5.0.5 + `@vitest/browser-playwright` (unit/interaction/browser/touch suites); Stryker 10.1.1 (mutation); Playwright 1.64.1; axe-core 4.14.0; pngjs; parse5. No new dependencies: the gate parses with the repository's existing TypeScript, and co-located stories (PD-3) add `@storybook/html-vite` as an elements devDependency — already pinned in the workspace, types only, never shipped (devDeps are absent from `files`).

**Storage**: none (repository files; committed baselines under `storybook/baselines/`).

**Testing**: Vitest projects per environment (unit/interaction in-process, touch, node, build, browser, browser-file), gate plants (`gates/plants/**`) plus in-process gate-decision tests (`gates/test/architecture*.test.ts`, the repository's convention for gate decisions), red/green TDD checks (`.specify/extensions/story/scripts/`), mutation diff selection (`gates/bin/mutation.ts`), visual regression + axe gates.

**Target Platform**: browsers (strict-CSP hosts, offline), Node for gates/tooling.

**Project Type**: component library (pnpm workspace: `@ocelle/tokens`, `@ocelle/styles`, `@ocelle/elements`, `@ocelle/storybook`).

**Performance Goals**: none new; build/test/gate runtimes must not regress (no threshold or run-policy changes, FR-024).

**Constraints**: strict CSP on built output; token-only styling; no `sk-` names; DCO sign-off on every commit; one commit per approved stage on this branch; draft PR against `workflow/design-evidence-and-execution-review`; base pinned at `14bf265d`.

**Scale/Scope**: 53 elements, 91 source modules (53 element + 36 shared support + the index.ts/browser.ts entry points), 561 test files repository-wide (261 under packages/elements — the subset that moves with components; 247 gates, 23 storybook), 904 visual baselines, 18 existing gates + 1 new, 53 export specifiers.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Framework-free `ocelle-` elements**: preserved — tags, classes, events, parts, slots, names unchanged (FR-018); no `sk-` name introduced; the prefix gate covers the new paths.
- **II. Tokens only**: preserved — styles move verbatim into `<tag>.styles.ts` as Lit CSS (adopted stylesheets), proven by a before/after css-template equivalence check keyed by tag that covers the `@media (forced-colors: active)` blocks as well as the `@cssprop` sets (C-4); the style-lint token-only rule and brand-rules gate cover the new paths; no raw literals, no external CSS loader, no CSP exception.
- **III. Accessible by construction**: preserved — no behavior change; axe gate re-runs over the same stories; story ids are pinned (PD-2), so the story-id-keyed axe-exception chain stays valid and C-4 proves it resolves (no stale/unrecorded-exception findings).
- **IV. Strict CSP / offline**: preserved — adopted stylesheets, no inline script/style, no network; the CSP gate runs on the built output whose entry paths change only under PD-1.
- **V. Storybook is the visual source of truth**: preserved as decided (PD-2) — titles re-layer to `<Layer>/<Component>` under the issue's explicit approval of the line-90/line-123 conflict; story ids, variants, states and the `<storyId>.<theme>.png` baseline keys stay byte-identical via `parameters.__id` pinning (proven supported in the pinned Storybook 10.6.5); no baseline re-capture, no key rename, no historical-record rewrite.
- **VI. Consumer needs drive scope; code is our own**: the consumer need is ownership/discovery/enforceability for the library team and its agent ecosystem (spec § Consumer Need); no code copied from any other library.
- **VII. Semantic versioning**: the package is private `0.0.0`, pre-1.0 ("the surface may change without a major bump"); the manifest's member surface is unchanged; module paths change under PD-1 with operator approval — recorded as a Decision Moment, not a constitution exception.
- **VIII. Test-first, proven non-vacuous**: every phase is red-first; the gate lands with plants proving each rule; moved files are never blanket-exempted; mutation re-pinning with evidence (R-10).
- **Workflow**: triage approved; Spec Kit flow with spec check, plan squad (including Architect Andy's architecture lens), tasks, execution contract, analyze, independent execution reviews, operator gates, test-first implementation with review rounds.

**Result**: PASS — no principle violation. The three issue-level operator decisions (PD-1 shipped paths, PD-2 Storybook identity, PD-3 story placement) are Decision Moments under the issue's stop-and-ask rule, not constitution exceptions; all three were ruled by the operator at the plan fork gate (2026-12-23, operator-decisions.md entries 4–6) before tasks are generated.

## Project Structure

### Documentation (this feature)

```text
specs/076-component-co-location-atomic-design/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R-01..R-13 (incl. the 53-element inventory)
├── data-model.md        # Phase 1: entities
├── quickstart.md        # Phase 1: validation guide
├── contracts/           # Phase 1: barrel API, architecture gate, classification inventory, compatibility
├── operator-decisions.md
├── reviews/             # spec check, plan squad, execution reviews
└── tasks.md             # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
packages/elements/
├── src/
│   ├── components/
│   │   ├── atoms/<tag>/{index.ts,<tag>.ts,<tag>.styles.ts,<tag>.test.ts,<tag>.browser.test.ts,<tag>.scenarios.ts,<tag>.stories.ts}
│   │   ├── molecules/<tag>/...
│   │   ├── organisms/<tag>/...
│   │   └── templates/<tag>/...
│   ├── shared/               # 23 genuinely shared modules (research R-05)
│   ├── index.ts              # package root barrel (unchanged position, re-pointed imports)
│   └── browser.ts            # browser bundle entry (unchanged position)
├── test/                     # shared drivers, commands, scenarios, node/build/browser-file suites
├── scripts/manifest.ts       # recursive discovery
├── tsconfig.json             # + excludes for test/scenario/story/fixture patterns (build emit only; root noEmit typecheck keeps covering them)
├── custom-elements.json      # regenerated (nested dist paths under PD-1)
└── package.json              # export values nested under PD-1; keys unchanged; @storybook/html-vite devDependency (types only, not shipped)

gates/
├── bin/architecture.ts       # NEW gate:architecture
├── lib/architecture/         # NEW graph builder + rules
├── test/architecture*.test.ts # NEW in-process decision tests (red-first)
├── plants/architecture/      # NEW plants (R-07; join the registry in the step-3 batch)
└── gates.json                # + architecture entry

storybook/
├── stories/                  # composition stories remain here (not custom elements); element-owned stories co-locate per PD-3; titles re-layer + ids pinned per PD-2
└── baselines/                # keys byte-identical under PD-2 (no re-capture, no rename)
```

**Structure Decision**: one directory per custom element under the existing package (no new package, no new release boundary); shared infrastructure in `src/shared/`; the gate in the existing `gates/` registry with the existing plant infrastructure. FR-003 style applicability (SPEC-1-03): an element module with a Lit `css` template gets a co-located `<tag>.styles.ts`; an element without one does not; the inventory records the per-element outcome in its `style-applicability` field, machine-checked.

## Complexity Tracking

No constitution violations to justify (Constitution Check: PASS). The three operator decisions are issue-contract decisions, not principle exceptions, recorded in `operator-decisions.md` entries 4–6.

## Decision Moments

- **PD-1 — R-01 shipped path shape: nested (decided 2026-12-23).** Export keys unchanged; resolved targets `./dist/components/<layer>/<tag>/<tag>.js`; manifest module paths nest; `pack.test.ts` and the scenario-4 equality test re-pinned with the decision id.
- **PD-2 — R-02 Storybook identity: re-title + pin ids (decided 2026-12-23).** Titles become `<Layer>/<Component>` under explicit approval of the issue's line-90/line-123 conflict; story ids pinned via `parameters.__id` (proven supported in the pinned Storybook 10.6.5); baseline keys `<storyId>.<theme>.png` and the axe-exception chain stay byte-identical; no re-capture; #165 stays open for future native grouping.
- **PD-3 — Story placement: co-locate (decided 2026-12-23).** Element-owned stories live in the component directories (keeps approved FR-004/US2 and the issue's tree); consequence plan: `@storybook/html-vite` elements devDependency (types only, not shipped), tsconfig excludes from build emit (root noEmit typecheck keeps covering), type-coverage plan for co-located tests and stories, ARCH-8 scoping for story-only defines, storybook/vitest glob re-pointing.