# Implementation Plan: Component co-location, barrel APIs and Atomic Design boundaries

**Branch**: `076-component-co-location-atomic-design` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/076-component-co-location-atomic-design/spec.md`, approved triage 076, issue #174.

## Summary

Restructure `@ocelle/elements` from 53 flat element modules into one directory per custom element under `packages/elements/src/components/<layer>/<tag>/` (Atomic Design layers), with explicit `index.ts` barrel APIs, component-owned styles/tests/scenarios/fixtures/stories co-located, genuinely shared modules in `src/shared/`, and a new non-vacuous `gate:architecture` enforcing placement, downward-only layer dependencies, documented same-layer edges, acyclicity and the shared boundary. Every pre-migration public contract is preserved except two changes that the issue explicitly routes to the operator: the shipped module paths become nested (`dist/components/<layer>/<tag>/<tag>.js`, export keys unchanged — research R-01) and Storybook layer navigation requires re-titling, which changes story IDs and baseline keys (research R-02). A new constitutional principle (MINOR) records the architecture; historical records stay immutable.

## Technical Context

**Language/Version**: TypeScript (strict, `erasableSyntaxOnly`, nodenext) on Node 26.13.0 (pinned), pnpm 12.16.1 (pinned).

**Primary Dependencies**: Lit 3.3.3; `@custom-elements-manifest/analyzer` 0.11.0 (manifest generation); Storybook 10.6.5 (`@storybook/html-vite`); Vitest 5.0.5 + `@vitest/browser-playwright` (unit/interaction/browser/touch suites); Stryker 10.1.1 (mutation); Playwright 1.64.1; axe-core 4.14.1; pngjs; parse5. No new dependencies: the gate parses with the repository's existing TypeScript.

**Storage**: none (repository files; committed baselines under `storybook/baselines/`).

**Testing**: Vitest projects per environment (unit/interaction in-process, touch, node, build, browser, browser-file), gate plants (`gates/plants/**`), red/green TDD checks (`.specify/extensions/story/scripts/`), mutation diff selection (`gates/bin/mutation.ts`), visual regression + axe gates.

**Target Platform**: browsers (strict-CSP hosts, offline), Node for gates/tooling.

**Project Type**: component library (pnpm workspace: `@ocelle/tokens`, `@ocelle/styles`, `@ocelle/elements`, `@ocelle/storybook`).

**Performance Goals**: none new; build/test/gate runtimes must not regress (no threshold or run-policy changes, FR-024).

**Constraints**: strict CSP on built output; token-only styling; no `sk-` names; DCO sign-off on every commit; one commit per approved stage on this branch; draft PR against `workflow/design-evidence-and-execution-review`; base pinned at `14bf265d`.

**Scale/Scope**: 53 elements, 91 source modules (53 element + 38 shared), ~200 test files, 904 visual baselines, 18 existing gates + 1 new, 53 export specifiers.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Framework-free `ocelle-` elements**: preserved — tags, classes, events, parts, slots, names unchanged (FR-018); no `sk-` name introduced; the prefix gate covers the new paths.
- **II. Tokens only**: preserved — styles move verbatim into `<tag>.styles.ts` as Lit CSS (adopted stylesheets); the style-lint token-only rule and brand-rules gate cover the new paths; no raw literals, no external CSS loader, no CSP exception.
- **III. Accessible by construction**: preserved — no behavior change; axe gate re-runs over the same stories (keys per R-02 decision).
- **IV. Strict CSP / offline**: preserved — adopted stylesheets, no inline script/style, no network; the CSP gate runs on the built output whose entry paths change only under R-01.
- **V. Storybook is the visual source of truth**: preserved subject to the R-02 operator decision — titles/IDs/variants/states and baselines change only with explicit approval; no baseline re-capture to conceal a difference (byte-identity proof required for any key rename).
- **VI. Consumer needs drive scope; code is our own**: the consumer need is ownership/discovery/enforceability for the library team and its agent ecosystem (spec § Consumer Need); no code copied from any other library.
- **VII. Semantic versioning**: the package is private `0.0.0`, pre-1.0 ("the surface may change without a major bump"); the manifest's member surface is unchanged; module paths change under R-01 with operator approval — recorded as a Decision Moment, not a constitution exception.
- **VIII. Test-first, proven non-vacuous**: every phase is red-first; the gate lands with plants proving each rule; moved files are never blanket-exempted; mutation re-pinning with evidence (R-10).
- **Workflow**: triage approved; Spec Kit flow with spec check, plan squad (including Architect Andy's architecture lens), tasks, execution contract, analyze, independent execution reviews, operator gates, test-first implementation with review rounds.

**Result**: PASS — no principle violation. Two issue-level operator decisions (R-01 shipped paths, R-02 Storybook identity) are Decision Moments under the issue's stop-and-ask rule, not constitution exceptions; both are presented at the plan gate before tasks are generated.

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
│   │   ├── atoms/<tag>/{index.ts,<tag>.ts,<tag>.styles.ts,<tag>.test.ts,<tag>.browser.test.ts,<tag>.scenarios.ts,<tag>.stories.ts?}
│   │   ├── molecules/<tag>/...
│   │   ├── organisms/<tag>/...
│   │   └── templates/<tag>/...
│   ├── shared/               # 23 genuinely shared modules (research R-05)
│   ├── index.ts              # package root barrel (unchanged position, re-pointed imports)
│   └── browser.ts            # browser bundle entry (unchanged position)
├── test/                     # shared drivers, commands, scenarios, node/build/browser-file suites
├── scripts/manifest.ts       # recursive discovery
├── custom-elements.json      # regenerated (nested dist paths under R-01)
└── package.json              # export values nested under R-01; keys unchanged

gates/
├── bin/architecture.ts       # NEW gate:architecture
├── lib/architecture/         # NEW graph builder + rules
├── plants/architecture/      # NEW plants (R-07)
└── gates.json                # + architecture entry

storybook/
├── stories/                  # story files re-pointed; titles per R-02 decision
└── baselines/                # keys per R-02 decision (byte-identical images under (b))
```

**Structure Decision**: one directory per custom element under the existing package (no new package, no new release boundary); shared infrastructure in `src/shared/`; the gate in the existing `gates/` registry with the existing plant infrastructure.

## Complexity Tracking

No constitution violations to justify (Constitution Check: PASS). The two operator decisions (R-01, R-02) are recorded in `operator-decisions.md` when the operator rules on them; they are issue-contract decisions, not principle exceptions.