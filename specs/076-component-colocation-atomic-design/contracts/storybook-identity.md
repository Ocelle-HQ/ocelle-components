# Contract: storybook identity and navigation

## Identity invariant (repo-provable)

Story ID = `slug(title)--slug(name)`; **preserving IDs ⇔ preserving every title and story
name verbatim**. IDs are the join key of: visual baselines (`storybook/baselines/<id>.<theme>.png`,
`gates/lib/visual-verdict.ts:66-72`), stray-baseline detection (`:157-163`), a11y exceptions
(`storybook/a11y-exceptions.json`, plan-row matched, `gates/lib/a11y-exceptions.ts:92-95`), and
hard-coded ID assertions in `storybook/test/integration/*`. The mission preserves all 452
story IDs; baselines, exceptions, and ID tests are **not touched**.

## File location (R-06.1)

- Element-owned `Elements/ocelle-*` stories (45 files) co-locate in component directories as
  `<name>.stories.ts`; titles/names/exports verbatim.
- Non-element compositions stay in `storybook/stories/`: 6 `Workflow Studio/*`, `Tokens`,
  `Base styles`, `Recipes/Pane action footer` (+ their co-located helper `.ts`/`.css`).
- `storybook/.storybook/main.ts` `stories` glob extends to
  `["../stories/*.stories.ts", "../../packages/elements/src/components/**/*.stories.ts"]`;
  `viteFinal` gains the fs-allow entry for the elements package if the build requires it
  (probe P-5 decides).
- Same-wave updates: `storybook/test/unit/main.test.ts:11` (re-pin the glob assertion to the
  new intended value — intentional config change), `storybook/README.md` story-location line
  (pinned by `storybook/test/unit/readme.test.ts:20`), and `gates/bin/story-evidence.ts`'s
  story path model — `implementationStoryPath` (`:302` matches `storybook/stories/**` only;
  `:329` throws otherwise) and `changedImplementationStory` (`:1051`) — extended to the
  component directories, with its tests (`gates/test/story-legacy-inputs.test.ts`,
  `gates/test/story-phase.test.ts`,
  `gates/test/integration/test-workflow-evidence.test.ts`) updated in the same wave
  (PLAN-FRESH-1-009). The anchored-popover story's glob in
  `storybook/test/unit/browser/anchored-popover.test.ts` needs **no** change: its helper
  stays (below).
- Story helpers: shared story helpers (`storybook/stories/render.ts`) stay where the
  remaining compositions need them. Recorded exception (PLAN-FRESH-1-003):
  `storybook/stories/anchored-popover.ts` + `.css` — the only element-story helper (the
  pane-action-footer/workflow-*/base/tokens helpers belong to non-element compositions that
  stay; `render.ts` is the precedent) — are classified **story-shared** and stay in
  `storybook/stories/`. Rationale: co-locating them would place their lines in the elements
  mutation group, whose only exercising test (`storybook/test/unit/browser/anchored-popover.test.ts`,
  `storybook-browser` project) does not run there — a structural NoCoverage; the moved story
  imports the helper cross-boundary (`../../../../../../storybook/stories/anchored-popover.ts` —
  six levels up from `src/components/<layer>/<short>/` to the repo root, per component-layout.md).
  P-5 proves the moved story's `../../../ocelle-*.ts` element imports resolve from the component
  location (build exit 0, story IDs identical, no fs.allow change); the six-level helper import
  itself was not exercised by any probe — its build resolution is a W8 implementation-phase
  verification item. If a future wave co-locates the helper, the mutation exclusion must move
  with it. The W1 inventory records this exception.
- Type-only imports from co-located stories (`@storybook/html-vite`) resolve via a new
  exact-pinned devDependency of `packages/elements` (`@storybook/html-vite` 10.6.5 — operator
  fork decision PLAN-A11Y-SECURITY-1-001 (a), recorded in
  `reviews/plan/round-1/refute.md`; the version is already locked for the storybook workspace,
  so the pins gate's offline-frozen install and release-age policy are satisfied). W8 carries
  the red/green verification task: `gate:typecheck` + `gate:lint` red before the dependency
  lands, green after, on the moved-story fixture.
- `config-copies` gate: `test_pathspec` already matches any depth
  (`gates/bin/config-copies.ts:12`); both copies stay byte-identical and unchanged.

## Navigation (R-06.2) — operator decision: freeze

Probe P-4 (receipt in `contracts/probe-evidence/`) proved the negative: Storybook 10.6.5
derives IDs as `sanitize(title)--sanitize(name)`; `tags` are only a manager filter facet; no
ID-preserving sidebar-grouping mechanism exists. Per the issue's fallback clause the trade-off
was presented to the operator (MOES-Media), who decided on 2026-12-28: **freeze** — navigation
structure unchanged (titles stay `Elements/ocelle-*` etc.), story IDs and baselines frozen.
The decision is recorded in spec.md's FR-020 and US4 annotations, which point here. Stories still
co-locate (location does not affect IDs or gates; P-5). Any future navigation reorganisation is
a separate mission requiring its own identity-contract approval.

## Acceptance

- Built `storybook/dist/index.json`: same story-ID set (452), same titles/names; `storybook-build`
  gate green; `visual` (904 story-themes, dual engine) and `axe` (904 runs) green **without
  baseline/exception edits** — any baseline diff is a failure, not an update (baseline updates
  only via `visual:update` + operator-authorized `visual-capture` marker, which this mission
  does not use).
- `storybook/test/integration/*` ID assertions pass unchanged.