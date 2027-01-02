# Probe P-4 — Storybook 10.6.5 ID-preserving navigation mechanism (RISK-003) — NEGATIVE FINDING

**Question**: Does the pinned Storybook 10.6.5 provide a manager-side mechanism (tags, manager annotations, docs
pages) that groups/reorganises sidebar navigation by Atomic Design layer WITHOUT altering the title/name-derived
story IDs?

**Method**: Disposable git worktree outside the clone, detached at the mission base (head
`1010cd62405692cfd4e5db97916f7b49c0f34283`; `pnpm install --frozen-lockfile` exit 0; worktree removed after the
probe). (1) Static inspection of the installed `storybook@10.6.5` package (csf-utils, core-server indexer, manager
runtime bundles). (2) Baseline build: `pnpm run build` in `storybook/` (exit 0), story IDs read from
`storybook/dist/index.json`. (3) ONE bounded experiment: added `tags: ["p4-probe"]` to the `meta` of
`storybook/stories/button.stories.ts` (worktree-local edit), rebuilt (exit 0), compared the ID sets and the entry
tags.

**Commands**: `pnpm run build` (storybook workspace); node one-liners reading `dist/index.json` (story count, ID
set, entry tags); `sed` edit of one story's `meta`; rebuild; re-read `dist/index.json`.

**Expected** (for the assumption to hold): an ID-preserving grouping mechanism exists in the installed package, and
the experiment leaves all 452 story IDs unchanged.

**Observed**:
- Story ID derivation is title/name-only: `toId = (kind, name) => sanitizeSafe(kind, "kind") + "--" + sanitizeSafe(name, "name")`
  with `sanitize = toLowerCase().replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>\{\}\[\]\\\/]/gi, "-")…`
  (`storybook/dist/_browser-chunks/chunk-NULBREPZ.js:19-24`); the indexer calls `toId(input.metaId ?? title,
  storyNameFromExport(input.exportName))` (`storybook/dist/core-server/index.js:16885`). Tags are combined into
  `entry.tags` (`combineTags`, `:16885`) and never reach the ID.
- The manager exposes tags only as a FILTER facet (`TagsFilterFn`, `TagsCounts`, `tagFilter` in
  `storybook/dist/manager/runtime.js`); no tree-grouping, sidebar-ordering or manager-annotation API that reorganises
  navigation was found in the installed package (manager-api bundle has no annotation surface; the sidebar tree is
  built client-side from entry titles).
- Baseline build: 452 entries, all `type: "story"`, all carrying tags (`dev`, `test`, `manifest`, `play-fn`).
- Experiment: after adding `tags: ["p4-probe"]`, the rebuild kept ALL 452 IDs identical (set-equal to baseline),
  the button entry carries the new tag, and `index.json` shows no grouping field of any kind (entries are keyed by
  ID; the tree remains title-driven). The experiment exited 0 for ID stability; the grouping assumption is
  DISPROVEN.

**Exit**: experiment 0 (IDs unchanged); assumption disproven — recorded as `failed`, not `passed`.

**Toolchain**: node v22.22.2 (local; pinned 26.13.0 — differs, noted; the build is the repo's own pinned
`storybook build` pipeline via pnpm); pnpm 12.16.1 (matches the `packageManager` pin); storybook 10.6.5 /
`@storybook/html-vite` 10.6.5 (exact pins, `storybook/package.json`).

**Isolation**: disposable worktree outside the clone at the base pin; the one story edit was worktree-local and
reverted (`git checkout`) before the next probe; worktree removed; no product change on the mission branch. Probe
head = base head `1010cd62405692cfd4e5db97916f7b49c0f34283`.

**Limitations**: inspection of minified manager bundles plus one build experiment. The `features` block
(`storybook/.storybook/main.ts:18-27`) disables only highlight/backgrounds/measure/outline/viewport/actions/
controls/interactions — it carries **no** `docs`/`autodocs` keys, so an earlier revision's claim that docs-only
pages/autodocs were "disabled by config" was false (corrected per round-1 finding PLAN-ARCHITECTURE-1-008). The
docs/autodocs avenue was not separately exercised: the baseline `index.json` holds 452 entries, all
`type: "story"` (no docs entries appeared in the build), and the experiment added none. The negative finding is
unaffected — it stands on the title/name-only `toId` derivation (an ID cannot depend on the docs surface) plus the
tags experiment.

**Design consequence**: research.md R-06.2's fallback branch applies — navigation cannot be reorganised by layer
without changing titles ⇒ IDs ⇒ the identity chain (baselines, a11y exceptions, hard-coded ID tests). Default:
navigation structure stays UNCHANGED (titles `Elements/ocelle-*`, `Workflow Studio/*`, `Tokens`, `Base styles`,
`Recipes/*` remain); story-file co-location proceeds regardless (P-5: location does not affect IDs or gates). Any
navigation reorganisation is an identity-contract change that requires an explicit operator decision before
implementation (issue #174 reserves it; `contracts/storybook-identity.md` §Navigation records the same branch).
