# Independent design review — dispositions

Review source: external architectural review of commit `dd86d491` (design phase, branch `076-ands-m01-component-architecture`), findings ANDS-M01-IR-001..005. This record documents the assessment, evidence and remediation of each finding. Historical review evidence (`reviews/spec/`, `reviews/plan/round-*`, `analysis-report.md` at `a4fabae10`) is never rewritten; this file is additive.

Branch state at remediation: merged `origin/main` (`b843a430f`, #145) at `587e2c3b9` — 0 behind, 5 ahead; implementation baseline is the reconciled tree.

## ANDS-M01-IR-001 — HIGH — Confirmed and resolved

**Finding**: `tasks.md` scheduled `flatten-dist.ts` (T020) in Phase 5, after the shared-infrastructure move and all four component waves, while `exports`/manifest contracts reference flat `dist/` paths — compatibility could break at every wave checkpoint.

**Assessment**: confirmed. `plan.md` R-02 already required a post-emit flatten step keeping `dist/` flat; only the task sequencing contradicted it.

**Resolution**: flatten-dist (red-first test + `build` wiring) moved from Phase 5 to Phase 2 (T020, prerequisites T004's inventory module graph), before the first source move. On the unmigrated tree it is an identity, so every wave ends with flat `dist/` paths live and every dist-consuming gate green. Artifacts amended: `tasks.md` (mission-base order line, Phase 2 purpose, T020 relocated with prereq T004, T010 prereq `T003–T009, T020`, old Phase 5 T020 removed, US3 dependency/parallel/MVP/checkpoint lines), `plan.md` (technical approach, tsconfig line), `research.md` (R-02 IR-001 note; R-12 step order — flatten in step 1, step 4 becomes manifest regeneration + visual/axe), `contracts/barrel-api.md` (shipped surface: flatten never moves test/story output because none is emitted).

**Alternatives rejected**: (a) keep T020 in Phase 5 and let waves end on nested `dist/` — breaks the zero-change guarantee mid-mission; (b) re-point `exports` at nested paths — public surface, forbidden by R-02/FR-013.

## ANDS-M01-IR-002 — HIGH — Confirmed and resolved

**Finding**: `data-model.md` described composition edges as "never a CI/verification dependency in later missions", contradicting ANDS #152/#153 and epic #157, where affected-component verification is a core objective.

**Assessment**: confirmed. Read ADR-0093 (merged as Proposed, Ocelle-HQ/docs#23), epic #157 and issues #152/#153. Epic #157 separates structural/verification dependency edges from semantic recommendation edges and requires M01's inventory not to preclude later modelling; the "never" clause did exactly that.

**Resolution**: `data-model.md` DependencyEdge `composition` kind re-scoped: M01 records composition as a structural fact only; whether it feeds later missions' CI/verification impact analysis is decided by their edge typing (#152 graph, #153 impact analysis) — M01 neither precludes nor mandates it. Layer rules apply to `implementation` and `registration` edges only; `composition` edges are checked against declarations only. M01 scope unchanged; no M02/M03 work introduced.

**Alternatives rejected**: keeping the "never" clause (blocks M03 affected analysis); promoting composition to a verification edge in M01 (scope expansion into #153).

## ANDS-M01-IR-003 — MEDIUM — Confirmed and resolved

**Finding**: the architecture gate compares barrels against a frozen pre-migration baseline; no documented path for post-M01 API evolution (new components, approved additions, semver breaking changes, type exports).

**Assessment**: confirmed. The baseline was migration evidence with no stated lifecycle, so the gate would either obstruct legitimate evolution or silently lose its R7 authority.

**Resolution**: baseline lifecycle documented in four artifacts — `research.md` R-05, `data-model.md` publicMembers, `contracts/architecture-gate.md` R7 row, `contracts/component-inventory.md`: frozen mission-base evidence during the migration; afterwards legitimate public-API evolution regenerates the same committed baseline (`architecture/public-api-baseline.json`) by the same command (`pnpm --filter @ocelle/elements run architecture:baseline`) in a reviewed, operator-visible-diff PR. Migration evidence stays historical; ongoing enforcement stays useful.

**Alternatives rejected**: dropping the baseline after migration (loses R7's authority and the zero-breaking-change evidence); hand-curating barrels going forward (the issue forbids a second hand-maintained API list).

## ANDS-M01-IR-004 — MEDIUM — Confirmed and resolved

**Finding**: co-located stories under `packages/elements/src/` may affect dependency resolution, TypeScript emit, packed package contents and the Storybook build; the design did not demonstrate exclusion of development-only code.

**Assessment**: confirmed as a design gap (not a demonstrated break): `tsconfig.json` emit excludes and the flatten step's behaviour on test/story output were not stated against the co-located layout.

**Resolution**: `plan.md` (tsconfig line: excludes story/test/scenario patterns from emit; scope notes the 55 storybook story files + 5 test files importing element sources), `contracts/barrel-api.md` shipped surface (`tsconfig.json` excludes `**/*.stories.ts`, `**/*.test.ts`, `**/*.scenarios.ts` from emit; the flatten step never moves test/story output because none is emitted), `tasks.md` T020 (same, FR-016). Demonstration at implementation: the pilot wave (T012) and the packed-package comparison (T022) prove no development-only file emits or ships; Storybook keeps owning its dependencies via the workspace, and co-located story imports resolve through the package's own `lit` dependency (declared today).

**Alternatives rejected**: leaving stories in `storybook/stories/` (the issue requires co-location of element-owned stories); a separate tsconfig build for stories (adds a build surface the mission must not create).

## ANDS-M01-IR-005 — MEDIUM — Confirmed and resolved

**Finding**: at the reviewed revision the branch was 4 ahead / 1 behind main; main carried #145 (button/tooltip behaviour, tests, manifest entries, three new shared modules); the documented research base differed from the branch's merge base.

**Assessment**: confirmed. Re-investigated on the current branch: `origin/main` is now merged into the branch (`587e2c3b9`, 0 behind / 5 ahead). Reconciled counts: `src/` files 88 → 91 (`button-description.ts`, `tooltip-button.ts`, `tooltip-description.ts` added), `test/` 259 → 261 (recursive `test/` 451 → 454), CEM change description-only so `gates/gates.json` stays 18 and the element count stays 53; the four known architectural conflicts are unchanged and remain accounted for (`research.md` R-03, `tasks.md` T008/T019 and the Notes section).

**Resolution**: mission base reconciled through the approved workflow (merge, no rebase, historical evidence preserved): `spec.md` Assumptions (mission-base assumption rewritten: triage base `f99bd33fc`, implementation baseline `587e2c3b9`, Phase 1 re-probes every count), `research.md` (base note + R-03 shared-module list + R-12), `plan.md` (scope counts), `tasks.md` (mission-base line, T001 baseline captured on the reconciled tree, T025 mutation base), `quickstart.md` (§4 mutation base). `f99bd33fc` remains valid triage-time evidence and is never rewritten.

**Alternatives rejected**: rebase onto main (rewrites the approved-commit history and the evidence SHAs the reviews reference); re-triaging from scratch (the reconciliation is additive and complete).

## Cross-cutting

- The four known architectural dependency conflicts (overlay→icon shared→component; `setContextSidebarCompact`, `setNavItemPresentation`, type `Row` component→component `@internal` imports) remain explicitly recorded with ownership (T008 escalations, operator resolution on issue #151, prerequisite of T019's exit-0 proof) — unchanged by this review cycle.
- No acceptance criterion was weakened; no implementation work was started; the branch is not merged.
- Verification: independent cross-artifact analysis and disposition verification agents were run over the amended artifacts; their reports are retained with this record's follow-up commit.