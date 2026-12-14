# Pre-migration spike: co-located story resolution and production exclusion

Date: 2026-12-14. Tree: reconciled implementation baseline `587e2c3b9` + working-tree design amendments. Toolchain: pinned — pnpm 12.16.1, `frozen-lockfile` enforced, `minimumReleaseAgeStrict` on. Ephemeral spike: every change reverted afterwards (verification at the end); the permanent proofs remain T012 (pilot wave) and T022 (packed-package comparison).

## Procedure

1. `git mv` one atom end-to-end, T012's mechanics for a single component: `src/ocelle-pill-tag.ts` → `src/components/atoms/ocelle-pill-tag/ocelle-pill-tag.ts`; `storybook/stories/pill-tag.stories.ts` → `src/components/atoms/ocelle-pill-tag/ocelle-pill-tag.stories.ts`.
2. Specifier rewrites: the moved module's five `src/`-root imports (`control.ts`, `define.ts`, `icon-slot.ts`, `ocelle-tooltip.ts`, `status.ts`) → `../../../`; the story's element imports → `../../../ocelle-icon.ts` + `./ocelle-pill-tag.ts`; all eight consumers (`src/index.ts`, five `test/*.test.ts`, `storybook/stories/app-shell.stories.ts`, `top-bar.stories.ts`) repointed.
3. Config surfaces as amended into T011: `packages/elements/tsconfig.json` excludes `**/*.stories.ts`, `**/*.test.ts`, `**/*.scenarios.ts` from emit; `storybook/.storybook/main.ts` stories glob extended with `../../packages/elements/src/components/**/*.stories.ts`.

## Results

| Check | Result |
|---|---|
| Root `gate:typecheck`, before devDep | **RED — TS2307** `Cannot find module '@storybook/html-vite'` in the co-located story: the type-only story import resolves against the Storybook workspace, not `@ocelle/elements` (pnpm strict isolation). Exactly the undeclared-dependency-access class IR-004 named. |
| Fix: devDependency `@storybook/html-vite` `10.6.5` in `@ocelle/elements` | The pin the Storybook workspace already locks — no version enters the tree that is not already pinned; not an upgrade. Lockfile: `frozen-lockfile` rejects a direct install; `pnpm install --lockfile-only` then `pnpm install --frozen-lockfile` (the lockfile's own prescribed flow). |
| Root `gate:typecheck`, after devDep | **GREEN** — "no type error in the files of tsconfig.json". |
| Storybook build (`pnpm run build` in `storybook/`) | **Succeeded**; the co-located story is picked up: id `elements-ocelle-pill-tag` present in `storybook/dist/index.json`. Identity preserved — the id derives from the story title, which did not move. |
| Package build (`tsc` emit) | **0** story/test files in `dist/` — the emit excludes work. Nested `dist/components/atoms/...` paths present: expected before `flatten-dist` (T020) — confirms the IR-001 sequencing (flatten lands in Phase 2, before the first source move). |
| `npm pack` | **0** story/test entries in the tarball. Nested paths as above (pre-flatten). |
| Browser bundle (`vite.browser.config.ts` from `src/index.ts`) | **0** `StoryObj` markers — the bundle imports the element barrel only; story code cannot enter it. |

## Conclusions

1. Co-located stories and their dependencies resolve correctly under the pinned toolchain **iff** (a) the Storybook glob covers `src/components/**` and (b) the elements package declares its story type dependency at the already-pinned version. Both are config-surface changes assigned to T011.
2. With the tsconfig emit excludes, no development-only code — including story helpers — emits into `dist/`, enters the packed package, or reaches the browser bundle. FR-016 holds mechanically; T012/T022 re-prove it on the real waves.
3. The spike also confirmed the flatten-dist identity requirement: on an unmigrated-with-moved-file tree the packed paths go nested unless flatten lands first (IR-001).

## Revert verification

`git checkout HEAD -- packages/elements storybook pnpm-lock.yaml`; spike directory removed; `git status` shows only the design-artifact amendments and the new review records — no package, storybook or lockfile residue.